"""Rebuild the published Parquet from the committed snapshot plus the three data fixes.

The document extract is already in site/public/data. This loads it into a DuckDB 2.0
database, resolves recipients the name rules now accept, pulls subaward pages that
were previously left unexpanded, fills Awarding Office from award detail, marks
deduped subaward lines, and writes the Parquet the site ships.
"""

from __future__ import annotations

import json

import duckdb

from usaid_ledger.awards import (
    _link_identifiers,
    apply_subaward_dedupe,
    backfill_awarding_offices,
    coalesce_blank_ueis,
    link_same_name_keys,
    ensure_subaward_columns,
    fetch_unexpanded_subawards,
    refresh_spending_over_time,
    resolve_pattern_entities,
    resolve_recipient,
    write_public_notes,
)
from usaid_ledger.reconcile import apply_quality_flags, backfill_award_details, build_reconciliation
from usaid_ledger.config import DB_PATH, ROOT
from usaid_ledger.export_pages import main as export_pages
from usaid_ledger.schema import SCHEMA

SNAPSHOT = ROOT / "site" / "public" / "data"
TABLES = [
    "ingest_runs",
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
    "subaward_fetches",
    "obligation_checks",
]


def _award_subtotal(con, award_id: str) -> dict:
    row = con.execute(
        """
        SELECT
            count(*) AS lines,
            coalesce(sum(amount), 0) AS raw_amount,
            coalesce(sum(amount) FILTER (
                WHERE coalesce(amount, 0) > 0 AND upper(coalesce(subaward_id, '')) <> 'VOID'
            ), 0) AS positive_amount,
            coalesce(sum(amount) FILTER (WHERE counts_in_total), 0) AS counted_amount,
            count(*) FILTER (WHERE counts_in_total) AS counted_lines
        FROM subawards
        WHERE prime_award_id = ?
        """,
        [award_id],
    ).fetchone()
    return {
        "award_id": award_id,
        "lines": row[0],
        "raw_amount": row[1],
        "positive_amount": row[2],
        "counted_amount": row[3],
        "counted_lines": row[4],
    }


def load_snapshot(con) -> None:
    con.execute(SCHEMA)
    for name in TABLES:
        path = SNAPSHOT / f"{name}.parquet"
        if name == "documents":
            con.execute(
                f"""
                INSERT INTO documents BY NAME
                SELECT *, NULL::VARCHAR AS local_path
                FROM read_parquet('{path}')
                """
            )
        else:
            con.execute(
                f"INSERT INTO {name} BY NAME SELECT * FROM read_parquet('{path}')"
            )
        rows = con.execute(f"SELECT count(*) FROM {name}").fetchone()[0]
        print(f"[snapshot] {name} {rows}", flush=True)


def open_database() -> duckdb.DuckDBPyConnection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    if DB_PATH.exists():
        print(f"[snapshot] reusing {DB_PATH}", flush=True)
        con = duckdb.connect(str(DB_PATH))
        ensure_subaward_columns(con)
        return con
    con = duckdb.connect(str(DB_PATH))
    load_snapshot(con)
    ensure_subaward_columns(con)
    return con


def recipient_total(con, entity_id: str) -> dict:
    row = con.execute(
        """
        SELECT
            count(DISTINCT a.generated_internal_id),
            coalesce(sum(a.award_amount), 0),
            coalesce(sum(a.total_outlays), 0),
            any_value(a.recipient_name),
            any_value(a.recipient_uei),
            count(*) FILTER (WHERE m.include_in_totals)
        FROM entity_matches m
        LEFT JOIN awards a ON a.recipient_key = m.recipient_key
        WHERE m.entity_id = ?
        """,
        [entity_id],
    ).fetchone()
    return {
        "entity_id": entity_id,
        "awards": row[0],
        "award_amount": row[1],
        "outlays": row[2],
        "recipient_name": row[3],
        "uei": row[4],
        "included_match_rows": row[5],
    }


def main() -> None:
    con = open_database()
    print("[duckdb]", con.execute("SELECT version()").fetchone()[0], flush=True)
    before = {
        "overview": con.execute(
            """
            WITH matched AS (
                SELECT recipient_key FROM entity_matches
                WHERE include_in_totals AND recipient_key IS NOT NULL
                GROUP BY 1
            )
            SELECT count(*), count(DISTINCT a.recipient_key),
                   round(sum(a.award_amount), 2), round(sum(a.total_outlays), 2)
            FROM awards a JOIN matched USING (recipient_key)
            """
        ).fetchone(),
        "irex": recipient_total(con, "organization:irex"),
        "AID620A1100002": _award_subtotal(con, "AID620A1100002"),
        "AID278A001000407": _award_subtotal(con, "AID278A001000407"),
        "offices": con.execute(
            "SELECT count(*), count(nullif(trim(awarding_office), '')) FROM awards"
        ).fetchone(),
    }
    resolve_recipient(con, "organization:cepps")
    resolve_recipient(con, "organization:fhi360")
    resolve_pattern_entities(con)
    coalesce_blank_ueis(con)
    link_same_name_keys(con)
    refresh_spending_over_time(con)
    _link_identifiers(con)
    fetch_unexpanded_subawards(con)
    backfill_awarding_offices(con)
    backfill_award_details(con)
    apply_subaward_dedupe(con)
    apply_quality_flags(con)
    build_reconciliation(con)
    write_public_notes(con)
    after = {
        "overview": con.execute(
            """
            WITH matched AS (
                SELECT recipient_key FROM entity_matches
                WHERE include_in_totals AND recipient_key IS NOT NULL
                GROUP BY 1
            )
            SELECT count(*), count(DISTINCT a.recipient_key),
                   round(sum(a.award_amount), 2), round(sum(a.total_outlays), 2),
                   round(sum(a.subaward_counted), 2), round(sum(a.total_subaward_amount), 2)
            FROM awards a JOIN matched USING (recipient_key)
            """
        ).fetchone(),
        "irex": recipient_total(con, "organization:irex"),
        "cepps": recipient_total(con, "organization:cepps"),
        "fhi": recipient_total(con, "organization:fhi360"),
        "AID620A1100002": _award_subtotal(con, "AID620A1100002"),
        "AID278A001000407": _award_subtotal(con, "AID278A001000407"),
        "AID615A1600011": _award_subtotal(con, "AID615A1600011"),
        "72038823CA00007": _award_subtotal(con, "72038823CA00007"),
        "offices": con.execute(
            """
            SELECT count(*) AS awards,
                   count(nullif(trim(awarding_office), '')) AS with_office,
                   count(DISTINCT nullif(trim(awarding_office), '')) AS distinct_offices
            FROM awards
            """
        ).fetchone(),
        "duckdb": con.execute("SELECT version()").fetchone()[0],
    }
    summary = {"before": before, "after": after}
    out = ROOT / "data" / "refresh-stats.json"
    out.write_text(json.dumps(summary, default=str, indent=2) + "\n")
    print(json.dumps(summary, default=str, indent=2), flush=True)
    con.close()
    export_pages()


if __name__ == "__main__":
    main()
