"""Re-runnable ingest. Each stage can be repeated; the database is rebuilt from the files on disk."""

from __future__ import annotations

import argparse
import json
import shutil
from datetime import datetime, timezone
from pathlib import Path

import duckdb

from usaid_ledger.awards import load_award_data
from usaid_ledger.config import DATA, DB_PATH, FILES, PARQUET
from usaid_ledger.download import download_all
from usaid_ledger.entities import extract_facts
from usaid_ledger.extract import extract_pdf, extract_xlsx
from usaid_ledger.index import fetch_index
from usaid_ledger.schema import SCHEMA


def _clean(value: str | None) -> str | None:
    if value is None:
        return None
    return value.replace("\x00", "")


def _insert_many(con, sql: str, rows: list[tuple], key: int | None = None) -> None:
    if not rows:
        return
    if key is not None:
        seen: set[object] = set()
        unique = []
        for row in rows:
            if row[key] in seen:
                continue
            seen.add(row[key])
            unique.append(row)
        rows = unique
    con.executemany(sql, rows)


def build_documents(con, index: dict, downloads: list[dict], skip_ocr: bool) -> None:
    by_name = {item["filename"]: item for item in downloads}
    for record in index["records"]:
        downloaded = by_name.get(record["filename"], {})
        doc_id = downloaded.get("sha256") or f"missing:{record['filename']}"
        path = Path(downloaded["local_path"]) if downloaded.get("local_path") else None
        pages = []
        cells = []
        extract_error = None
        usable = downloaded.get("status") in {"downloaded", "cached"} and downloaded.get("prefix_ok") is not False
        try:
            if path and path.exists() and usable and record["media_type"] == "pdf":
                print(f"[extract] {record['filename']}", flush=True)
                pages = extract_pdf(path, skip_ocr=skip_ocr)
            elif path and path.exists() and usable and record["media_type"] == "xlsx":
                print(f"[extract] {record['filename']}", flush=True)
                pages, cells = extract_xlsx(path)
        except Exception as exc:
            extract_error = f"extract failed: {exc}"[:500]
            print(f"[extract] failed {record['filename']}: {extract_error}", flush=True)
            pages = []
            cells = []
        text_pages = sum(1 for page in pages if (page.get("char_count") or 0) > 0)
        con.execute(
            """
            INSERT INTO documents VALUES (
                ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            )
            """,
            [
                doc_id,
                record["release_ordinal"],
                record["publisher_record_id"],
                record["title"],
                record["publisher_category"],
                record["publisher_detail"],
                record["filename"],
                record["media_type"],
                record["source_url"],
                str(path) if path else None,
                downloaded.get("sha256"),
                record.get("sha256_prefix"),
                downloaded.get("prefix_ok"),
                downloaded.get("bytes"),
                downloaded.get("status"),
                downloaded.get("error") or extract_error,
                len(pages) if record["media_type"] == "pdf" else None,
                text_pages,
            ],
        )
        _insert_many(
            con,
            "INSERT INTO pages VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                (
                    doc_id,
                    page["page_number"],
                    page["sheet_name"],
                    _clean(page["text"]),
                    page["char_count"],
                    page["extract_method"],
                    page["extract_error"],
                )
                for page in pages
            ],
        )
        _insert_many(
            con,
            "INSERT INTO sheet_cells VALUES (?, ?, ?, ?, ?, ?)",
            [
                (
                    doc_id,
                    cell["sheet_name"],
                    cell["row_number"],
                    cell["column_number"],
                    cell["column_letter"],
                    _clean(cell["value_text"]),
                )
                for cell in cells
            ],
        )


def build_facts(con) -> None:
    pages = [
        {
            "doc_id": doc_id,
            "page_number": page_number,
            "sheet_name": sheet_name,
            "text": text or "",
            "extract_method": method,
        }
        for doc_id, page_number, sheet_name, text, method in con.execute(
            "SELECT doc_id, page_number, sheet_name, text, extract_method FROM pages"
        ).fetchall()
    ]
    cells = [
        {
            "doc_id": doc_id,
            "sheet_name": sheet,
            "row_number": row,
            "value_text": value or "",
        }
        for doc_id, sheet, row, value in con.execute(
            "SELECT doc_id, sheet_name, row_number, value_text FROM sheet_cells"
        ).fetchall()
    ]
    print(f"[entities] scanning {len(pages)} pages and {len(cells)} cells", flush=True)
    facts = extract_facts(pages, cells)
    _insert_many(
        con,
        "INSERT INTO entities VALUES (?, ?, ?, ?, ?)",
        [
            (row["entity_id"], row["entity_type"], row["name"], row["kind"], row["resolve_awards"])
            for row in facts["entities"].values()
        ],
        key=0,
    )
    _insert_many(
        con,
        "INSERT INTO mentions VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
            (
                row["mention_id"],
                row["entity_id"],
                row["doc_id"],
                row["page_number"],
                row["sheet_name"],
                row["row_number"],
                row["char_start"],
                row["char_end"],
                row["quote"],
                row["extractor"],
                row["ambiguous"],
            )
            for row in facts["mentions"]
        ],
        key=0,
    )
    _insert_many(
        con,
        "INSERT INTO document_amounts VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
            (
                row["amount_id"],
                row["doc_id"],
                row["page_number"],
                row["sheet_name"],
                row["row_number"],
                row["raw_text"],
                row["amount_usd"],
                row["qualifier"],
                row["parse_method"],
                row["quote"],
            )
            for row in facts["amounts"]
        ],
        key=0,
    )
    _insert_many(
        con,
        "INSERT INTO document_dates VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [
            (
                row["date_id"],
                row["doc_id"],
                row["page_number"],
                row["sheet_name"],
                row["row_number"],
                row["raw_text"],
                row["parsed_date"],
                row["quote"],
            )
            for row in facts["dates"]
        ],
        key=0,
    )
    _insert_many(
        con,
        "INSERT INTO document_identifiers VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [
            (
                row["identifier_id"],
                row["doc_id"],
                row["page_number"],
                row["sheet_name"],
                row["row_number"],
                row["identifier_type"],
                row["raw_text"],
                row["normalized"],
                row["quote"],
            )
            for row in facts["identifiers"]
        ],
        key=0,
    )


def export_parquet(con) -> None:
    if PARQUET.exists():
        shutil.rmtree(PARQUET)
    PARQUET.mkdir(parents=True)
    tables = [
        "documents",
        "pages",
        "sheet_cells",
        "entities",
        "mentions",
        "document_amounts",
        "document_dates",
        "document_identifiers",
        "entity_matches",
        "awards",
        "subawards",
        "obligations_by_year",
        "document_award_links",
        "source_notes",
        "obligation_checks",
        "award_queries",
        "subaward_fetches",
    ]
    for table in tables:
        dest = str(PARQUET / f"{table}.parquet").replace("'", "''")
        con.execute(f"COPY (SELECT * FROM {table}) TO '{dest}' (FORMAT PARQUET)")


def summarize(con) -> dict:
    def count(table: str) -> int:
        return con.execute(f"SELECT count(*) FROM {table}").fetchone()[0]

    top = con.execute(
        """
        SELECT a.recipient_name, a.recipient_uei, a.recipient_key,
               sum(a.award_amount) AS obligations,
               count(*) AS awards,
               max(m.confidence) AS confidence,
               arg_max(m.method, m.confidence) AS method
        FROM awards a
        JOIN entity_matches m ON m.recipient_key = a.recipient_key AND m.include_in_totals
        GROUP BY 1, 2, 3
        ORDER BY obligations DESC NULLS LAST
        LIMIT 10
        """
    ).fetchall()
    summary = {
        "duckdb_version": con.execute("SELECT version()").fetchone()[0],
        "documents": count("documents"),
        "documents_with_text": con.execute(
            "SELECT count(*) FROM documents WHERE text_page_count > 0"
        ).fetchone()[0],
        "pages": count("pages"),
        "sheet_cells": count("sheet_cells"),
        "entities": count("entities"),
        "mentions": count("mentions"),
        "document_amounts": count("document_amounts"),
        "parsed_document_amounts": con.execute(
            "SELECT count(*) FROM document_amounts WHERE amount_usd IS NOT NULL"
        ).fetchone()[0],
        "identifiers": count("document_identifiers"),
        "entity_matches": count("entity_matches"),
        "matches_in_totals": con.execute(
            "SELECT count(*) FROM entity_matches WHERE include_in_totals"
        ).fetchone()[0],
        "awards": count("awards"),
        "subawards": count("subawards"),
        "document_award_links": count("document_award_links"),
        "top_recipients": [
            {
                "recipient_name": row[0],
                "recipient_uei": row[1],
                "recipient_key": row[2],
                "obligations": row[3],
                "awards": row[4],
                "confidence": row[5],
                "method": row[6],
                "usaspending_recipient": (
                    f"https://www.usaspending.gov/recipient/uei/{row[1]}/latest" if row[1] else None
                ),
            }
            for row in top
        ],
    }
    (DATA / "summary.json").write_text(json.dumps(summary, indent=2, default=str), encoding="utf-8")
    print(json.dumps(summary, indent=2, default=str), flush=True)
    return summary


def main() -> None:
    parser = argparse.ArgumentParser(description="Ingest USAID Files and USAspending awards into DuckDB 2.0")
    parser.add_argument("--skip-video", action="store_true")
    parser.add_argument("--skip-ocr", action="store_true")
    parser.add_argument("--refresh-awards", action="store_true")
    args = parser.parse_args()

    DATA.mkdir(parents=True, exist_ok=True)
    started = datetime.now(timezone.utc)
    print("[index] fetching usaid.gov", flush=True)
    index = fetch_index()
    print(
        f"[index] {index['record_count']} files {index['media_counts']} zip={index.get('zip_url')}",
        flush=True,
    )
    if index["record_count"] < 200:
        raise SystemExit(f"Expected about 248 files, parsed {index['record_count']}")

    downloads = download_all(index["records"], skip_video=args.skip_video)
    if DB_PATH.exists():
        DB_PATH.unlink()
    wal = Path(str(DB_PATH) + ".wal")
    if wal.exists():
        wal.unlink()
    con = duckdb.connect(str(DB_PATH))
    version = con.execute("SELECT version()").fetchone()[0]
    print(f"[duckdb] {version}", flush=True)
    if not str(version).startswith("v2.0") and not str(version).startswith("2.0"):
        raise SystemExit(f"DuckDB 2.0.x required, found {version}")
    con.execute(SCHEMA)
    con.execute(
        """
        INSERT INTO ingest_runs VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, NULL)
        """,
        [
            started.strftime("%Y%m%dT%H%M%SZ"),
            started,
            version,
            index["index_url"],
            index["fetched_at"],
            index["index_sha256"],
            index.get("publisher_notice"),
            index.get("zip_url"),
            index["record_count"],
        ],
    )
    con.execute(
        "INSERT INTO source_notes VALUES (?, ?, ?)",
        [
            "files-are-not-a-ledger",
            "scope",
            "The USAID Files are memos, emails, briefings, spreadsheets, and videos. "
            "Dollar figures printed in them are document statements, not obligations. "
            "Obligation and outlay totals come only from USAspending award fields.",
        ],
    )
    build_documents(con, index, downloads, args.skip_ocr)
    build_facts(con)
    load_award_data(con, refresh=args.refresh_awards)
    export_parquet(con)
    summarize(con)
    con.execute(
        "UPDATE ingest_runs SET finished_at = ? WHERE finished_at IS NULL",
        [datetime.now(timezone.utc)],
    )
    con.close()
    print(f"[done] {DB_PATH}", flush=True)


if __name__ == "__main__":
    main()
