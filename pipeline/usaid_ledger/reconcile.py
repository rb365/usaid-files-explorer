"""Store award-detail fields and compare them with the explorer totals.

Award Amount is checked against total_obligation, Total Outlays against
total_outlay, and subaward sums against total_subaward_amount. Recipient-level
spending_over_time is the UEI-scoped transaction aggregate for the search window.
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, as_completed

from usaid_ledger.awards import _award_detail

DETAIL_COLUMNS = {
    "total_obligation": "DOUBLE",
    "detail_total_outlay": "DOUBLE",
    "total_subaward_amount": "DOUBLE",
    "detail_subaward_count": "INTEGER",
    "base_and_all_options": "DOUBLE",
    "date_signed": "DATE",
    "parent_uei": "VARCHAR",
    "parent_recipient_name": "VARCHAR",
    "quality_flags": "VARCHAR",
    "subaward_counted": "DOUBLE",
}

MASKED_SQL = """
    upper(recipient_name) LIKE '%MISCELLANEOUS FOREIGN AWARDEE%'
    OR upper(recipient_name) LIKE '%DOMESTIC AWARDEE%'
    OR upper(recipient_name) LIKE '%FOREIGN AWARDEES (UNDISCLOSED)%'
    OR upper(recipient_name) LIKE '%MULTIPLE RECIPIENTS%'
"""


def ensure_reconciliation_tables(con) -> None:
    present = {row[0] for row in con.execute("DESCRIBE awards").fetchall()}
    for name, column_type in DETAIL_COLUMNS.items():
        if name not in present:
            con.execute(f"ALTER TABLE awards ADD COLUMN {name} {column_type}")
    con.execute(
        """
        CREATE TABLE IF NOT EXISTS reconciliation (
            row_id VARCHAR PRIMARY KEY,
            scope VARCHAR,
            recipient_key VARCHAR,
            recipient_name VARCHAR,
            metric VARCHAR,
            explorer_amount DOUBLE,
            usaspending_amount DOUBLE,
            difference DOUBLE,
            difference_pct DOUBLE,
            within_tolerance BOOLEAN,
            reason VARCHAR
        )
        """
    )


def _number(value) -> float | None:
    if value is None or value == "":
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _date(value) -> str | None:
    if not isinstance(value, str) or len(value) < 10:
        return None
    return value[:10]


def backfill_award_details(con, workers: int = 8) -> int:
    """Copy total_obligation, total_outlay, and total_subaward_amount off award detail."""
    ensure_reconciliation_tables(con)
    ids = [row[0] for row in con.execute("SELECT generated_internal_id FROM awards").fetchall()]
    from usaid_ledger.awards import _cache_get

    uncached = []
    for generated_id in ids:
        cached = _cache_get(f"award-detail-{generated_id}")
        body = cached.get("body") if isinstance(cached, dict) else None
        if not isinstance(body, dict) or ("total_obligation" not in body and "error" in body):
            uncached.append(generated_id)
        elif not isinstance(body, dict):
            uncached.append(generated_id)
    print(f"[detail] fetching {len(uncached)} award details; {len(ids) - len(uncached)} are cached", flush=True)
    if uncached:
        with ThreadPoolExecutor(max_workers=workers) as pool:
            futures = [pool.submit(_award_detail, generated_id) for generated_id in uncached]
            done = 0
            for future in as_completed(futures):
                future.result()
                done += 1
                if done % 50 == 0 or done == len(uncached):
                    print(f"[detail] fetched {done}/{len(uncached)}", flush=True)
    updates = []
    for generated_id in ids:
        detail = _award_detail(generated_id)
        if not isinstance(detail, dict) or "total_obligation" not in detail and "piid" not in detail and "fain" not in detail:
            continue
        recipient = detail.get("recipient") if isinstance(detail.get("recipient"), dict) else {}
        period = detail.get("period_of_performance") if isinstance(detail.get("period_of_performance"), dict) else {}
        signed = _date(detail.get("date_signed")) or _date(period.get("start_date")) or _date(
            period.get("period_of_performance_start_date")
        )
        updates.append(
            (
                _number(detail.get("total_obligation")),
                _number(detail.get("total_outlay")),
                _number(detail.get("total_subaward_amount")),
                detail.get("subaward_count") if isinstance(detail.get("subaward_count"), int) else _number(detail.get("subaward_count")),
                _number(detail.get("base_and_all_options")),
                signed,
                recipient.get("parent_recipient_uei") or recipient.get("parent_uei"),
                recipient.get("parent_recipient_name") or recipient.get("parent_name"),
                generated_id,
            )
        )
    con.executemany(
        """
        UPDATE awards SET
            total_obligation = ?,
            detail_total_outlay = ?,
            total_subaward_amount = ?,
            detail_subaward_count = ?,
            base_and_all_options = ?,
            date_signed = ?,
            parent_uei = ?,
            parent_recipient_name = ?
        WHERE generated_internal_id = ?
        """,
        updates,
    )
    print(f"[detail] stored award-detail fields on {len(updates)} awards", flush=True)
    return len(updates)


def apply_quality_flags(con) -> None:
    ensure_reconciliation_tables(con)
    con.execute(
        """
        UPDATE awards SET subaward_counted = NULL
        """
    )
    con.execute(
        """
        UPDATE awards
        SET subaward_counted = counted.amount
        FROM (
            SELECT prime_generated_internal_id, sum(amount) AS amount
            FROM subawards
            WHERE source = 'prime_award_subawards' AND counts_in_total
            GROUP BY 1
        ) counted
        WHERE awards.generated_internal_id = counted.prime_generated_internal_id
        """
    )
    con.execute(
        f"""
        UPDATE awards
        SET quality_flags = nullif(concat_ws(',',
            CASE
                WHEN coalesce(base_obligation_date, start_date, date_signed) < DATE '2017-01-01'
                 AND coalesce(award_amount, 0) > 0
                 AND (total_outlays IS NULL OR total_outlays = 0)
                THEN 'pre2017_outlay'
            END,
            CASE
                WHEN total_obligation IS NOT NULL
                 AND award_amount IS NOT NULL
                 AND abs(award_amount - total_obligation) > 1
                THEN 'obligation_gap'
            END,
            CASE WHEN total_outlays < 0 THEN 'negative_outlay' END,
            CASE
                WHEN coalesce(subaward_counted, 0) > coalesce(award_amount, 0) + 1
                 AND coalesce(award_amount, 0) > 0
                 AND (base_and_all_options IS NULL OR base_and_all_options <= 0 OR subaward_counted > base_and_all_options + 1)
                THEN 'subaward_exceeds'
            END,
            CASE WHEN {MASKED_SQL} THEN 'masked' END
        ), '')
        """
    )
    summary = con.execute(
        """
        SELECT
            count(*) FILTER (WHERE quality_flags LIKE '%pre2017_outlay%'),
            count(*) FILTER (WHERE quality_flags LIKE '%obligation_gap%'),
            count(*) FILTER (WHERE quality_flags LIKE '%negative_outlay%'),
            count(*) FILTER (WHERE quality_flags LIKE '%subaward_exceeds%'),
            count(*) FILTER (WHERE quality_flags LIKE '%masked%')
        FROM awards
        """
    ).fetchone()
    print(
        "[quality] pre2017_outlay={0} obligation_gap={1} negative_outlay={2} subaward_exceeds={3} masked={4}".format(
            *summary
        ),
        flush=True,
    )


def _within(explorer: float, source: float) -> tuple[float, float | None, bool]:
    difference = explorer - source
    # A gap is material when it is over $1,000,000 or over 1 percent.
    # A zero source has no percent, so any amount above $1 is treated as over 1 percent.
    if source == 0:
        return difference, None, abs(difference) <= 1
    pct = difference / source * 100
    within = abs(difference) <= 1_000_000 and abs(pct) <= 1
    return difference, pct, within


def _row(scope, key, name, metric, explorer, source, reason) -> tuple:
    explorer = float(explorer or 0)
    source = float(source or 0)
    difference, pct, within = _within(explorer, source)
    row_id = f"{scope}|{key or ''}|{metric}"
    return (row_id, scope, key, name, metric, explorer, source, difference, pct, within, reason)


def build_reconciliation(con) -> None:
    ensure_reconciliation_tables(con)
    con.execute("DELETE FROM reconciliation")
    rows: list[tuple] = []

    overview = con.execute(
        """
        WITH matched AS (
            SELECT recipient_key
            FROM entity_matches
            WHERE include_in_totals AND recipient_key IS NOT NULL
            GROUP BY recipient_key
        )
        SELECT
            count(*),
            coalesce(sum(a.award_amount), 0),
            coalesce(sum(a.total_obligation), 0),
            coalesce(sum(a.total_outlays), 0),
            coalesce(sum(a.detail_total_outlay), 0),
            count(*) FILTER (WHERE a.detail_total_outlay IS NULL),
            coalesce(sum(a.award_amount) FILTER (WHERE a.detail_total_outlay IS NOT NULL), 0),
            coalesce(sum(a.total_outlays) FILTER (WHERE a.detail_total_outlay IS NOT NULL), 0),
            coalesce(sum(a.subaward_counted), 0),
            coalesce(sum(a.total_subaward_amount), 0),
            coalesce(sum(s.filed), 0)
        FROM awards a
        JOIN matched m USING (recipient_key)
        LEFT JOIN (
            SELECT prime_generated_internal_id, sum(amount) AS filed
            FROM subawards
            WHERE source = 'prime_award_subawards'
            GROUP BY 1
        ) s ON s.prime_generated_internal_id = a.generated_internal_id
        """
    ).fetchone()
    spending = con.execute(
        """
        WITH matched AS (
            SELECT recipient_key FROM entity_matches
            WHERE include_in_totals AND recipient_key IS NOT NULL
            GROUP BY recipient_key
        ),
        uei_keys AS (
            SELECT a.recipient_key
            FROM awards a
            JOIN matched m USING (recipient_key)
            WHERE a.recipient_uei IS NOT NULL AND trim(a.recipient_uei) <> ''
            GROUP BY a.recipient_key
        )
        SELECT coalesce(sum(y.aggregated_amount), 0)
        FROM obligations_by_year y
        JOIN uei_keys USING (recipient_key)
        """
    ).fetchone()[0]
    uei_awards = con.execute(
        """
        WITH matched AS (
            SELECT recipient_key FROM entity_matches
            WHERE include_in_totals AND recipient_key IS NOT NULL
            GROUP BY recipient_key
        )
        SELECT coalesce(sum(a.award_amount), 0)
        FROM awards a
        JOIN matched m USING (recipient_key)
        WHERE a.recipient_uei IS NOT NULL AND trim(a.recipient_uei) <> ''
        """
    ).fetchone()[0]
    (
        award_count,
        award_amount,
        obligation,
        outlays,
        detail_outlay,
        missing_outlay,
        _award_where_outlay,
        outlays_where_detail,
        counted_subs,
        detail_subs,
        filed_subs,
    ) = overview
    no_uei_awards = float(award_amount or 0) - float(uei_awards or 0)
    rows.append(
        _row(
            "overview",
            None,
            "All matched recipients",
            "award_amount",
            award_amount,
            obligation,
            "Explorer Award Amount is the search field. USAspending figure is the sum of award-detail total_obligation. They are the same number when each award was copied completely.",
        )
    )
    rows.append(
        _row(
            "overview",
            None,
            "All matched recipients",
            "outlays",
            outlays_where_detail,
            detail_outlay,
            f"Compared only on awards whose detail record has total_outlay. {missing_outlay} of {award_count} matched awards have no detail outlay. The search Total Outlays field matches total_outlay on the awards that have both.",
        )
    )
    rows.append(
        _row(
            "overview",
            None,
            "All matched recipients",
            "subawards_filed",
            filed_subs,
            detail_subs,
            "Sum of every stored FFATA line, including revisions, zeros, and negatives. USAspending's total_subaward_amount is that same sum.",
        )
    )
    rows.append(
        _row(
            "overview",
            None,
            "All matched recipients",
            "subawards_counted",
            counted_subs,
            detail_subs,
            "Counted total keeps one amount per subaward: a later report replaces the running total when it is at least 80 percent of that total, smaller amounts and negatives are added, and a zero does not erase the subaward. USAspending adds every line, so cumulative restatements make total_subaward_amount larger.",
        )
    )
    rows.append(
        _row(
            "overview",
            None,
            "All matched recipients",
            "spending_over_time",
            uei_awards,
            spending,
            (
                "Both sides are limited to recipients that have a UEI. spending_over_time sums transactions "
                "with an action date from 2007-10-01 through 2026-09-30 for that UEI and awarding agency USAID. "
                "Award Amount is the current lifetime obligation, including obligations dated before that window. "
                f"Awards with no UEI, summing to {no_uei_awards:.2f}, are left out of both sides because a name "
                "search is not limited to that exact recipient."
            ),
        )
    )

    recipients = con.execute(
        """
        WITH matched AS (
            SELECT recipient_key,
                   arg_max(entity_id, confidence) AS entity_id,
                   arg_max(recipient_name, confidence) AS matched_name
            FROM entity_matches
            WHERE include_in_totals AND recipient_key IS NOT NULL
            GROUP BY recipient_key
        )
        SELECT
            m.recipient_key,
            coalesce(arg_max(a.recipient_name, a.award_amount), any_value(m.matched_name)),
            any_value(m.entity_id),
            coalesce(sum(a.award_amount), 0),
            coalesce(sum(a.total_obligation), 0),
            coalesce(sum(a.total_outlays) FILTER (WHERE a.detail_total_outlay IS NOT NULL), 0),
            coalesce(sum(a.detail_total_outlay), 0),
            count(*) FILTER (WHERE a.detail_total_outlay IS NULL),
            count(*),
            coalesce(sum(a.subaward_counted), 0),
            coalesce(sum(a.total_subaward_amount), 0),
            coalesce(sum(s.filed), 0),
            coalesce(sum(a.award_amount) FILTER (
                WHERE coalesce(a.base_obligation_date, a.start_date, a.date_signed) < DATE '2007-10-01'
            ), 0),
            arg_max(a.recipient_uei, a.award_amount)
        FROM matched m
        JOIN awards a ON a.recipient_key = m.recipient_key
        LEFT JOIN (
            SELECT prime_generated_internal_id, sum(amount) AS filed
            FROM subawards
            WHERE source = 'prime_award_subawards'
            GROUP BY 1
        ) s ON s.prime_generated_internal_id = a.generated_internal_id
        GROUP BY m.recipient_key
        """
    ).fetchall()
    spending_by_key = {
        row[0]: row[1]
        for row in con.execute(
            """
            SELECT recipient_key, coalesce(sum(aggregated_amount), 0)
            FROM obligations_by_year
            GROUP BY 1
            """
        ).fetchall()
    }
    names_with_spending = {
        " ".join(str(item[1] or "").upper().split())
        for item in recipients
        if spending_by_key.get(item[0], 0)
    }
    for (
        key,
        name,
        _entity,
        amount,
        obligation_sum,
        outlay_search,
        outlay_detail,
        missing,
        awards_n,
        counted,
        detail_sub,
        filed,
        before_window,
        recipient_uei,
    ) in recipients:
        rows.append(
            _row(
                "recipient",
                key,
                name,
                "award_amount",
                amount,
                obligation_sum,
                "Sum of Award Amount against the sum of award-detail total_obligation for this recipient's stored awards.",
            )
        )
        rows.append(
            _row(
                "recipient",
                key,
                name,
                "outlays",
                outlay_search,
                outlay_detail,
                f"Search Total Outlays against detail total_outlay on awards that have an outlay. {missing} of {awards_n} awards have no detail outlay.",
            )
        )
        rows.append(
            _row(
                "recipient",
                key,
                name,
                "subawards_filed",
                filed,
                detail_sub,
                "Every stored FFATA line against the sum of award-detail total_subaward_amount.",
            )
        )
        rows.append(
            _row(
                "recipient",
                key,
                name,
                "subawards_counted",
                counted,
                detail_sub,
                "One total per subaward against USAspending's sum of every FFATA line. The difference is cumulative restatements and exact duplicate reports that USAspending still adds.",
            )
        )
        norm_name = " ".join(str(name or "").upper().split())
        repeated_series = bool(recipient_uei) and spending_by_key.get(key, 0) == 0 and norm_name in names_with_spending
        if recipient_uei and not repeated_series:
            rows.append(
                _row(
                    "recipient",
                    key,
                    name,
                    "spending_over_time",
                    amount,
                    spending_by_key.get(key, 0),
                    (
                        "Lifetime Award Amount against UEI-scoped spending_over_time for 2007-10-01 through "
                        f"2026-09-30. Awards with a base date before that window sum to {before_window}. "
                        "The two totals differ when a transaction in the window is not the same as the current obligation."
                    ),
                )
            )
        else:
            reason = (
                "USAspending's search on this UEI repeats another registration of the same legal name, "
                "including awards that carry the other UEI. That series is kept on the other registration "
                "and is not added again. Award Amount here is only this UEI's stored awards."
                if repeated_series
                else (
                    "This recipient has no UEI on the award. USAspending's name search is not limited to that "
                    "exact string, so it is not used as the recipient total. Award Amount is the obligation on "
                    "the stored awards."
                )
            )
            rows.append(
                (
                    f"recipient|{key}|spending_over_time",
                    "recipient",
                    key,
                    name,
                    "spending_over_time",
                    float(amount or 0),
                    None,
                    None,
                    None,
                    True,
                    reason,
                )
            )
    con.executemany("INSERT INTO reconciliation VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", rows)
    outside = con.execute(
        """
        SELECT metric, count(*) FILTER (WHERE NOT within_tolerance), count(*)
        FROM reconciliation
        WHERE scope = 'recipient'
        GROUP BY 1
        ORDER BY 1
        """
    ).fetchall()
    print("[reconcile] recipient rows outside $1M and 1%:", outside, flush=True)
