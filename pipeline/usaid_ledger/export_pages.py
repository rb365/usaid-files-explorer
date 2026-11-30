"""Write the public Parquet tables used by the GitHub Pages build.

The source PDFs stay on disk. Each document row keeps its usaid.gov URL.
Local filesystem paths are not exported.
"""

from __future__ import annotations

import json
from pathlib import Path

import duckdb

from usaid_ledger.config import DB_PATH, ROOT

OUT = ROOT / "site" / "public" / "data"

# One file per table, ZSTD. None of these approaches the 100 MB Pages file limit.
EXPORTS: dict[str, str] = {
    "documents": "SELECT * EXCLUDE (local_path) FROM documents",
    "pages": "SELECT * FROM pages",
    "sheet_cells": "SELECT * FROM sheet_cells",
    "entities": "SELECT * FROM entities",
    "mentions": "SELECT * FROM mentions",
    "document_amounts": "SELECT * FROM document_amounts",
    "document_dates": "SELECT * FROM document_dates",
    "document_identifiers": "SELECT * FROM document_identifiers",
    "entity_matches": "SELECT * FROM entity_matches",
    "awards": "SELECT * EXCLUDE (query_id) FROM awards",
    "subawards": "SELECT * EXCLUDE (query_id) FROM subawards",
    "obligations_by_year": "SELECT * EXCLUDE (query_id) FROM obligations_by_year",
    "document_award_links": "SELECT * FROM document_award_links",
    "source_notes": "SELECT * FROM source_notes",
    "subaward_fetches": "SELECT * FROM subaward_fetches",
    "obligation_checks": "SELECT * FROM obligation_checks",
    "reconciliation": "SELECT * FROM reconciliation",
    "ingest_runs": "SELECT * FROM ingest_runs",
}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    con = duckdb.connect(str(DB_PATH), read_only=True)
    files = []
    for name, select in EXPORTS.items():
        path = OUT / f"{name}.parquet"
        con.execute(
            f"COPY ({select}) TO '{path}' (FORMAT PARQUET, COMPRESSION ZSTD)"
        )
        rows = con.execute(f"SELECT count(*) FROM ({select})").fetchone()[0]
        size = path.stat().st_size
        files.append({"name": name, "file": path.name, "rows": rows, "bytes": size})
        print(f"{name:24} {rows:8} {size:10}")
    version = con.execute("SELECT version()").fetchone()[0]
    notice = con.execute(
        "SELECT publisher_notice, index_url, index_fetched_at, record_count, zip_url FROM ingest_runs ORDER BY started_at DESC LIMIT 1"
    ).fetchone()
    total = sum(item["bytes"] for item in files)
    manifest = {
        "built_with_duckdb": version,
        "browser_engine": "DuckDB-WASM 1.33.1-dev57.0",
        "compression": "zstd",
        "bytes": total,
        "files": files,
        "index_url": notice[1] if notice else None,
        "index_fetched_at": str(notice[2]) if notice else None,
        "record_count": notice[3] if notice else None,
        "zip_url": notice[4] if notice else None,
        "omitted": [
            "source PDFs, spreadsheets, and videos",
            "documents.local_path",
            "award_queries (USAspending request log)",
            "query_id columns",
        ],
    }
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"total {total} bytes")
    con.close()


if __name__ == "__main__":
    main()
