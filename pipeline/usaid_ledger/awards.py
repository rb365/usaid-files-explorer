"""Pull USAID prime awards and subawards for recipients named in the files.

Money figures are copied from USAspending fields. This module does not
allocate, prorate, or otherwise estimate dollars.
"""

from __future__ import annotations

import hashlib
import json
import re
import threading
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date, datetime, timezone

import pycountry

from usaid_ledger.config import (
    AWARD_WINDOW_END,
    AWARD_WINDOW_START,
    AWARDING_AGENCY,
    CACHE,
    TOTALS_CONFIDENCE,
)
from usaid_ledger.gazetteer import ORGANIZATIONS
from usaid_ledger.http_util import api_post, browser_get

API = "https://api.usaspending.gov"
AWARD_GROUPS = [
    ("grants", ["02", "03", "04", "05"], "grants"),
    ("contracts", ["A", "B", "C", "D"], "contracts"),
    ("idvs", ["IDV_A", "IDV_B", "IDV_B_A", "IDV_B_B", "IDV_B_C", "IDV_C", "IDV_D", "IDV_E"], "idvs"),
    ("loans", ["07", "08"], "loans"),
    ("other_financial_assistance", ["06", "10"], "other"),
    ("direct_payments", ["09", "11", "-1"], "direct_payments"),
]
SUB_GROUPS = [
    (
        "assistance",
        ["02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "-1"],
    ),
    (
        "procurement",
        ["A", "B", "C", "D", "IDV_A", "IDV_B", "IDV_B_A", "IDV_B_B", "IDV_B_C", "IDV_C", "IDV_D", "IDV_E"],
    ),
]
AWARD_FIELDS = [
    "Award ID",
    "Recipient Name",
    "Recipient UEI",
    "Award Amount",
    "Total Outlays",
    "Description",
    "Award Type",
    "Awarding Agency",
    "Awarding Sub Agency",
    "Awarding Office",
    "Funding Agency",
    "Funding Sub Agency",
    "Funding Office",
    "Start Date",
    "End Date",
    "Base Obligation Date",
    "Place of Performance Country Code",
    "CFDA Number",
    "generated_internal_id",
]
GAZETTEER_BY_ID = {f"organization:{org['id']}": org for org in ORGANIZATIONS}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _qid(payload: dict) -> str:
    raw = json.dumps(payload, sort_keys=True)
    return hashlib.sha1(raw.encode()).hexdigest()[:16]


def _recipient_key(name: str | None, uei: str | None) -> str:
    if uei:
        return f"uei:{uei}"
    slug = re.sub(r"[^A-Z0-9]+", "-", (name or "UNKNOWN").upper()).strip("-")
    return f"name:{slug}"


def _fiscal_year(value: str | None) -> int | None:
    if not value:
        return None
    try:
        parsed = date.fromisoformat(value[:10])
    except ValueError:
        return None
    return parsed.year + 1 if parsed.month >= 10 else parsed.year


def _country_name(code: str | None) -> str | None:
    if not code:
        return None
    code = code.strip().upper()
    try:
        if len(code) == 3:
            found = pycountry.countries.get(alpha_3=code)
        elif len(code) == 2:
            found = pycountry.countries.get(alpha_2=code)
        else:
            found = None
    except Exception:
        found = None
    return found.name if found else None


def _cache_get(key: str):
    path = CACHE / "usaspending" / f"{key}.json"
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return None


def _cache_put(key: str, payload: dict) -> None:
    folder = CACHE / "usaspending"
    folder.mkdir(parents=True, exist_ok=True)
    (folder / f"{key}.json").write_text(json.dumps(payload), encoding="utf-8")


def _post(endpoint: str, payload: dict, refresh: bool) -> tuple[int, dict | str, str]:
    query_id = _qid({"endpoint": endpoint, "payload": payload})
    if not refresh:
        with _cache_lock:
            cached = _cache_get(query_id)
        if cached is not None:
            return cached["status"], cached["body"], query_id
    status, body = api_post(API + endpoint, payload)
    with _cache_lock:
        _cache_put(query_id, {"status": status, "body": body, "endpoint": endpoint, "payload": payload})
    return status, body, query_id


def _record_query(con, query_id: str, endpoint: str, payload: dict, status: int, note: str) -> None:
    con.execute(
        """
        INSERT INTO award_queries
        SELECT ?, ?, ?, ?, ?, ?
        WHERE NOT EXISTS (SELECT 1 FROM award_queries WHERE query_id = ?)
        """,
        [query_id, endpoint, json.dumps(payload), status, _now(), note, query_id],
    )


def _base_filters(recipient_name: str, agency_role: str) -> dict:
    return {
        "agencies": [{"type": agency_role, "tier": "toptier", "name": AWARDING_AGENCY}],
        "recipient_search_text": [recipient_name],
        "time_period": [{"start_date": AWARD_WINDOW_START, "end_date": AWARD_WINDOW_END}],
    }


def _accepted_names(org: dict, refresh: bool) -> list[str]:
    found = []
    patterns = [re.compile(pattern) for pattern in org.get("recipient_patterns") or []]
    searches = []
    for text in org.get("search") or [org["name"]]:
        for variant in _search_variants(text):
            if variant not in searches:
                searches.append(variant)
    for text in searches:
        status, body, _ = _post(
            "/api/v2/autocomplete/recipient/",
            {"search_text": text, "limit": 25},
            refresh,
        )
        if status != 200 or not isinstance(body, dict):
            continue
        for row in body.get("results") or []:
            name = (row.get("recipient_name") or "").strip()
            if name and _name_accepted(org, patterns, name) and name not in found:
                found.append(name)
    if not found:
        # Autocomplete sometimes misses a legal name that the award index still has.
        # Read recipient names off the first award page and keep only accepted matches.
        for text in searches:
            if len(text) < 6:
                continue
            for group, codes, _count_key in AWARD_GROUPS[:2]:
                payload = {
                    "filters": {**_base_filters(text, "awarding"), "award_type_codes": codes},
                    "fields": ["Recipient Name"],
                    "limit": 50,
                    "page": 1,
                    "sort": "Award Amount",
                    "order": "desc",
                    "subawards": False,
                }
                status, body, _ = _post("/api/v2/search/spending_by_award/", payload, refresh)
                if status != 200 or not isinstance(body, dict):
                    continue
                for item in body.get("results") or []:
                    name = (item.get("Recipient Name") or "").strip()
                    if name and _name_accepted(org, patterns, name) and name not in found:
                        found.append(name)
                if found:
                    break
            if found:
                break
    return found


def _norm(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", value.lower()).strip()


_LEGAL_REST = re.compile(
    r"^(?:,?\s+(?:INC\.?|INCORPORATED|L\.L\.C\.|LLC|LTD\.?|LIMITED|CORP\.?|CORPORATION|LP|LLP))*$"
)
_PARENTHETICAL = re.compile(r"\([^)]*\)")
_LEGAL_TAIL = re.compile(
    r"(?:\s+(?:INC|INCORPORATED|LLC|LTD|LIMITED|CORP|CORPORATION|LP|LLP|L L C))+$"
)


def fold_org_name(value: str) -> str:
    """Compare organization names after '&' / 'and', punctuation, and a leading 'The'.

    Parenthetical acronyms and legal suffixes are removed so 'Inc.' and '(FHI)' do
    not make a second organization. The remaining words still have to match.
    """
    text = (value or "").upper().replace("&", " AND ")
    text = text.replace("'", "").replace("’", "").replace("`", "")
    text = _PARENTHETICAL.sub(" ", text)
    text = re.sub(r"[^A-Z0-9]+", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    text = re.sub(r"^THE\s+", "", text)
    previous = None
    while text and previous != text:
        previous = text
        text = _LEGAL_TAIL.sub("", text).strip()
    return text


def _search_variants(text: str) -> list[str]:
    found: list[str] = []

    def add(value: str) -> None:
        value = " ".join((value or "").split())
        if value and value not in found:
            found.append(value)

    add(text)
    add(text.replace("&", " and "))
    add(re.sub(r"\band\b", "&", text, flags=re.IGNORECASE))
    folded = fold_org_name(text)
    if folded:
        add(folded)
        if not folded.startswith("THE "):
            add(f"THE {folded}")
    return found


def _folded_pattern(pattern: re.Pattern[str]) -> re.Pattern[str] | None:
    source = pattern.pattern
    source = source.replace(r"\.", "")
    source = source.replace(r"\,", " ")
    source = source.replace("&", " AND ")
    source = source.replace("-", " ")
    source = source.replace("(?:", "(")
    source = source.replace(",", " ")
    source = re.sub(r"[ ]{2,}", " ", source)
    try:
        return re.compile(source)
    except re.error:
        return None
# An exact ($) rule written for the bare name also accepts that name plus a
# short parenthetical acronym and/or a legal suffix. It does not accept a
# longer different name that merely shares a prefix.
_TRAILING_QUALIFIER = re.compile(
    r"(?:\s+\([A-Z0-9]{2,12}\))?(?:,?\s+(?:INC\.?|INCORPORATED|L\.L\.C\.|LLC|LTD\.?|LIMITED|CORP\.?|CORPORATION|LP|LLP))+$"
)
_cache_lock = threading.Lock()


def _pattern_accepts_one(pattern: re.Pattern[str], upper_name: str) -> bool:
    match = pattern.search(upper_name)
    if not match:
        return False
    if pattern.pattern.endswith("$"):
        return True
    # A trailing word-boundary pattern may take a legal suffix and nothing else,
    # so "Freedom House" does not become "Freedom House Mini Mart".
    if pattern.pattern.endswith(r"\b"):
        return _LEGAL_REST.fullmatch(upper_name[match.end() :]) is not None
    return True


def _pattern_accepts(pattern: re.Pattern[str], upper_name: str) -> bool:
    candidates = [upper_name]
    ampersand = re.sub(r"\s+", " ", upper_name.replace("&", " AND ")).strip()
    if ampersand not in candidates:
        candidates.append(ampersand)
    light = ampersand.replace(".", "").replace(",", " ").replace("'", "").replace("’", "")
    light = re.sub(r"\s+", " ", light).strip()
    if light not in candidates:
        candidates.append(light)
    folded = fold_org_name(upper_name)
    if folded and folded not in candidates:
        candidates.append(folded)
    compiled = [pattern]
    folded_pattern = _folded_pattern(pattern)
    if folded_pattern is not None and folded_pattern.pattern != pattern.pattern:
        compiled.append(folded_pattern)
    for candidate in candidates:
        for compiled_pattern in compiled:
            if _pattern_accepts_one(compiled_pattern, candidate):
                return True
    if pattern.pattern.endswith("$"):
        stripped = _TRAILING_QUALIFIER.sub("", upper_name).strip()
        if stripped and stripped != upper_name and _pattern_accepts_one(pattern, stripped):
            return True
    return False


_SUFFIX_CLASS = {
    "INC": "inc",
    "INCORPORATED": "inc",
    "LLC": "llc",
    "L L C": "llc",
    "LTD": "ltd",
    "LIMITED": "ltd",
    "CORP": "corp",
    "CORPORATION": "corp",
    "LP": "lp",
    "LLP": "llp",
}


def _stem_and_suffix(value: str) -> tuple[str, str | None]:
    """Fold punctuation and a leading 'The' without dropping a legal suffix.

    Two different suffixes (LLC and Corporation) are different legal persons.
    A missing suffix still matches the same words plus one suffix, which is how
    a file name omits 'Inc.'
    """
    text = (value or "").upper().replace("&", " AND ")
    text = text.replace("'", "").replace("’", "").replace("`", "")
    text = _PARENTHETICAL.sub(" ", text)
    text = re.sub(r"[^A-Z0-9]+", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    text = re.sub(r"^THE\s+", "", text)
    for suffix in sorted(_SUFFIX_CLASS, key=len, reverse=True):
        if text.endswith(f" {suffix}"):
            return text[: -(len(suffix) + 1)].strip(), _SUFFIX_CLASS[suffix]
    return text, None


def _same_folded_organization(left: str, right: str) -> bool:
    stem_left, suffix_left = _stem_and_suffix(left)
    stem_right, suffix_right = _stem_and_suffix(right)
    if not stem_left or stem_left != stem_right:
        return False
    if suffix_left is None or suffix_right is None:
        return True
    return suffix_left == suffix_right


def _name_accepted(org: dict, patterns: list[re.Pattern[str]], recipient_name: str) -> bool:
    upper = recipient_name.upper()
    if patterns:
        return any(_pattern_accepts(pattern, upper) for pattern in patterns)
    return _same_folded_organization(recipient_name, org.get("name") or "")


def _page_awards(con, recipient_name: str, agency_role: str, refresh: bool) -> list[dict]:
    filters = _base_filters(recipient_name, agency_role)
    status, body, query_id = _post("/api/v2/search/spending_by_award_count/", {"filters": filters}, refresh)
    _record_query(con, query_id, "/api/v2/search/spending_by_award_count/", {"filters": filters}, status, recipient_name)
    counts = body.get("results") if status == 200 and isinstance(body, dict) else {}
    rows = []
    for group, codes, count_key in AWARD_GROUPS:
        if not counts or not counts.get(count_key):
            continue
        page = 1
        while page <= 80:
            payload = {
                "filters": {**filters, "award_type_codes": codes},
                "fields": AWARD_FIELDS,
                "limit": 100,
                "page": page,
                "sort": "Award Amount",
                "order": "desc",
                "subawards": False,
            }
            status, body, query_id = _post("/api/v2/search/spending_by_award/", payload, refresh)
            _record_query(con, query_id, "/api/v2/search/spending_by_award/", payload, status, f"{recipient_name} {group} p{page}")
            if status != 200 or not isinstance(body, dict):
                con.execute(
                    "INSERT INTO source_notes VALUES (?, ?, ?)",
                    [
                        f"award-page-{query_id}",
                        "usaspending_award_page",
                        f"{recipient_name} {group} page {page} returned {status}: {str(body)[:500]}",
                    ],
                )
                break
            batch = body.get("results") or []
            for item in batch:
                if (item.get("Recipient Name") or "").upper() != recipient_name.upper():
                    continue
                item["_query_id"] = query_id
                item["_group"] = group
                item["_role"] = agency_role
                rows.append(item)
            if not body.get("page_metadata", {}).get("hasNext") or not batch:
                break
            page += 1
        if page > 80:
            con.execute(
                "INSERT INTO source_notes VALUES (?, ?, ?)",
                [
                    f"cap-{agency_role}-{recipient_name}-{group}",
                    "award_page_cap",
                    f"Stopped after 80 pages for {recipient_name} {group} ({agency_role} agency).",
                ],
            )
    return rows


def _spending_over_time(con, recipient_name: str, recipient_key: str, refresh: bool, uei: str | None = None) -> None:
    # A legal-name search also matches other organizations that share those words.
    # The UEI is the recipient the award rows use.
    payload = {"group": "fiscal_year", "filters": _base_filters(uei or recipient_name, "awarding")}
    status, body, query_id = _post("/api/v2/search/spending_over_time/", payload, refresh)
    _record_query(con, query_id, "/api/v2/search/spending_over_time/", payload, status, recipient_name)
    if status != 200 or not isinstance(body, dict):
        return
    for row in body.get("results") or []:
        year = int(row["time_period"]["fiscal_year"])
        con.execute(
            """
            INSERT INTO obligations_by_year VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                recipient_key,
                recipient_name,
                year,
                row.get("aggregated_amount"),
                row.get("Contract_Obligations"),
                row.get("Grant_Obligations"),
                row.get("Idv_Obligations"),
                row.get("Loan_Obligations"),
                row.get("Direct_Obligations"),
                row.get("Other_Obligations"),
                query_id,
            ],
        )


def _insert_award(con, item: dict) -> None:
    award_key = item.get("generated_internal_id")
    if not award_key:
        return
    existing = con.execute(
        "SELECT usaid_role FROM awards WHERE generated_internal_id = ?",
        [award_key],
    ).fetchone()
    role = "both" if existing and existing[0] != item["_role"] else item["_role"]
    if existing and existing[0] == item["_role"]:
        return
    if existing and existing[0] != item["_role"]:
        con.execute(
            "UPDATE awards SET usaid_role = 'both' WHERE generated_internal_id = ?",
            [award_key],
        )
        return
    uei = item.get("Recipient UEI") or None
    name = item.get("Recipient Name")
    base = item.get("Base Obligation Date")
    code = item.get("Place of Performance Country Code")
    con.execute(
        """
        INSERT INTO awards (
            generated_internal_id, award_id, recipient_name, recipient_uei, recipient_key,
            award_amount, total_outlays, award_amount_field, description, award_type,
            award_type_group, awarding_agency, awarding_sub_agency, awarding_office,
            funding_agency, funding_sub_agency, funding_office, start_date, end_date,
            base_obligation_date, fiscal_year, place_country_code, place_country_name,
            cfda_number, usaid_role, query_id, source_url
        ) VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
        )
        """,
        [
            award_key,
            item.get("Award ID"),
            name,
            uei,
            _recipient_key(name, uei),
            item.get("Award Amount"),
            item.get("Total Outlays"),
            "Award Amount",
            item.get("Description"),
            item.get("Award Type"),
            item["_group"],
            item.get("Awarding Agency"),
            item.get("Awarding Sub Agency"),
            item.get("Awarding Office"),
            item.get("Funding Agency"),
            item.get("Funding Sub Agency"),
            item.get("Funding Office"),
            item.get("Start Date"),
            item.get("End Date"),
            base,
            _fiscal_year(base),
            code,
            _country_name(code),
            item.get("CFDA Number"),
            role if not existing else "both",
            item.get("_query_id"),
            f"https://www.usaspending.gov/award/{award_key}",
        ],
    )


def _subawards_for_prime(con, generated_id: str, prime_award_id: str, prime_name: str, refresh: bool) -> None:
    page = 1
    fetched = 0
    complete = False
    note = "no subaward pages returned"
    while page <= 30:
        payload = {
            "order": "desc",
            "limit": 100,
            "page": page,
            "sort": "amount",
            "award_id": generated_id,
        }
        status, body, query_id = _post("/api/v2/subawards/", payload, refresh)
        _record_query(con, query_id, "/api/v2/subawards/", payload, status, generated_id)
        if status != 200 or not isinstance(body, dict):
            note = f"page {page} returned {status}"
            complete = False
            break
        fetched += 1
        results = body.get("results") or []
        for row in results:
            sub_id = row.get("subaward_number")
            amount = row.get("amount")
            action = row.get("action_date")
            sub_name = row.get("recipient_name")
            report_id = row.get("id")
            identity = report_id if report_id is not None else f"{sub_id}|{sub_name}|{amount}|{action}|{row.get('description')}"
            key = hashlib.sha1(f"{generated_id}|{identity}".encode()).hexdigest()[:20]
            con.execute(
                """
                INSERT INTO subawards (
                    subaward_key, prime_generated_internal_id, prime_award_id, prime_recipient_name,
                    subaward_id, subrecipient_name, amount, action_date, description,
                    source, source_url, query_id
                )
                SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
                WHERE NOT EXISTS (SELECT 1 FROM subawards WHERE subaward_key = ?)
                """,
                [
                    key,
                    generated_id,
                    prime_award_id,
                    prime_name,
                    sub_id,
                    sub_name,
                    amount,
                    action,
                    row.get("description"),
                    "prime_award_subawards",
                    f"https://www.usaspending.gov/award/{generated_id}",
                    query_id,
                    key,
                ],
            )
        meta = body.get("page_metadata") or {}
        if not meta.get("hasNext") or not results:
            complete = True
            note = "pagination finished"
            break
        page += 1
    else:
        complete = False
        note = "stopped at 30 pages"
    con.execute(
        """
        INSERT INTO subaward_fetches
        SELECT ?, ?, ?, ?
        WHERE NOT EXISTS (SELECT 1 FROM subaward_fetches WHERE generated_internal_id = ?)
        """,
        [generated_id, fetched, complete, note, generated_id],
    )


def _subawards_as_subrecipient(con, recipient_name: str, refresh: bool) -> None:
    for group, codes in SUB_GROUPS:
        page = 1
        while page <= 40:
            payload = {
                "filters": {**_base_filters(recipient_name, "awarding"), "award_type_codes": codes},
                "fields": [
                    "Sub-Award ID",
                    "Sub-Awardee Name",
                    "Sub-Award Amount",
                    "Prime Award ID",
                    "Prime Recipient Name",
                    "Sub-Award Date",
                    "Awarding Agency",
                ],
                "limit": 100,
                "page": page,
                "sort": "Sub-Award Amount",
                "order": "desc",
                "subawards": True,
            }
            status, body, query_id = _post("/api/v2/search/spending_by_award/", payload, refresh)
            _record_query(con, query_id, "/api/v2/search/spending_by_award/", payload, status, f"sub {recipient_name} {group}")
            if status != 200 or not isinstance(body, dict):
                break
            results = body.get("results") or []
            for row in results:
                if (row.get("Sub-Awardee Name") or "").upper() != recipient_name.upper():
                    continue
                prime_generated = row.get("prime_award_generated_internal_id")
                sub_id = row.get("Sub-Award ID")
                amount = row.get("Sub-Award Amount")
                action = row.get("Sub-Award Date")
                key = hashlib.sha1(
                    f"subsearch|{prime_generated}|{sub_id}|{recipient_name}|{amount}|{action}".encode()
                ).hexdigest()[:20]
                con.execute(
                    """
                    INSERT INTO subawards (
                        subaward_key, prime_generated_internal_id, prime_award_id, prime_recipient_name,
                        subaward_id, subrecipient_name, amount, action_date, description,
                        source, source_url, query_id
                    )
                    SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
                    WHERE NOT EXISTS (SELECT 1 FROM subawards WHERE subaward_key = ?)
                    """,
                    [
                        key,
                        prime_generated,
                        row.get("Prime Award ID"),
                        row.get("Prime Recipient Name"),
                        sub_id,
                        row.get("Sub-Awardee Name"),
                        amount,
                        action,
                        None,
                        "subrecipient_search",
                        f"https://www.usaspending.gov/award/{prime_generated}" if prime_generated else None,
                        query_id,
                        key,
                    ],
                )
            if not (body.get("page_metadata") or {}).get("hasNext") or not results:
                break
            page += 1


def _spot_check(con) -> None:
    rows = con.execute(
        """
        SELECT generated_internal_id, award_amount, total_outlays
        FROM awards
        WHERE award_amount IS NOT NULL
        ORDER BY award_amount DESC
        LIMIT 8
        """
    ).fetchall()
    matched_amount = 0
    matched_outlay = 0
    for generated_id, amount, outlays in rows:
        try:
            # curl_cffi's browser impersonation receives the HTML API browser.
            # The JSON document is what the field comparison uses.
            import urllib.request
            request = urllib.request.Request(
                f"{API}/api/v2/awards/{generated_id}/",
                headers={"Accept": "application/json", "User-Agent": "usaid-files-ledger/1.0"},
            )
            with urllib.request.urlopen(request, timeout=60) as response:
                detail = json.load(response)
        except Exception as exc:
            detail = {"error": str(exc)}
        obligation = detail.get("total_obligation") if isinstance(detail, dict) else None
        outlay = detail.get("total_outlay") if isinstance(detail, dict) else None
        amount_equal = obligation is not None and float(obligation) == float(amount)
        outlay_equal = outlay is not None and outlays is not None and float(outlay) == float(outlays)
        matched_amount += int(amount_equal)
        matched_outlay += int(outlay_equal)
        con.execute(
            "INSERT INTO obligation_checks VALUES (?, ?, ?, ?, ?, ?, ?)",
            [generated_id, amount, obligation, outlays, outlay, amount_equal, outlay_equal],
        )
    con.execute(
        "INSERT INTO source_notes VALUES (?, ?, ?)",
        [
            "obligation-spot-check",
            "obligation_field",
            (
                f"On {len(rows)} high-dollar awards, USAspending Award Amount matched "
                f"award-detail total_obligation {matched_amount} time(s), and Total Outlays "
                f"matched total_outlay {matched_outlay} time(s). "
                "The award table stores Award Amount and Total Outlays under those field names."
            ),
        ],
    )


def _link_identifiers(con) -> None:
    awards = con.execute(
        "SELECT generated_internal_id, award_id, recipient_uei FROM awards"
    ).fetchall()
    compact_to_awards: dict[str, list[str]] = {}
    ueis = {}
    for generated_id, award_id, uei in awards:
        compact = re.sub(r"[^A-Z0-9]", "", (award_id or "").upper())
        if len(compact) >= 8:
            compact_to_awards.setdefault(compact, []).append(generated_id)
        if uei:
            ueis.setdefault(uei.upper(), []).append(generated_id)
    identifiers = con.execute(
        """
        SELECT identifier_id, doc_id, page_number, sheet_name, row_number, normalized, quote
        FROM document_identifiers
        """
    ).fetchall()
    for identifier_id, doc_id, page, sheet, row, normalized, quote in identifiers:
        for generated_id in compact_to_awards.get(normalized or "", []):
            link_id = hashlib.sha1(f"{identifier_id}|{generated_id}".encode()).hexdigest()[:20]
            con.execute(
                """
                INSERT INTO document_award_links
                SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
                WHERE NOT EXISTS (SELECT 1 FROM document_award_links WHERE link_id = ?)
                """,
                [
                    link_id,
                    doc_id,
                    page,
                    sheet,
                    row,
                    generated_id,
                    None,
                    "award_id",
                    1.0,
                    quote,
                    "award_id_in_document",
                    link_id,
                ],
            )
    # UEI tokens are matched only against UEIs present on loaded awards.
    if not ueis:
        return
    pages = con.execute("SELECT doc_id, page_number, sheet_name, text FROM pages").fetchall()
    uei_re = re.compile(r"\b[A-Z0-9]{12}\b")
    for doc_id, page, sheet, text in pages:
        if not text:
            continue
        for match in uei_re.finditer(text.upper()):
            token = match.group(0)
            if token not in ueis:
                continue
            start = match.start()
            quote = re.sub(r"\s+", " ", text[max(0, start - 140) : start + 160]).strip()[:500]
            for generated_id in ueis[token][:1]:
                link_id = hashlib.sha1(f"uei|{doc_id}|{page}|{sheet}|{token}".encode()).hexdigest()[:20]
                con.execute(
                    """
                    INSERT INTO document_award_links
                    SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
                    WHERE NOT EXISTS (SELECT 1 FROM document_award_links WHERE link_id = ?)
                    """,
                    [
                        link_id,
                        doc_id,
                        page,
                        sheet,
                        None,
                        generated_id,
                        token,
                        "uei",
                        1.0,
                        quote,
                        "uei_in_document",
                        link_id,
                    ],
                )


def _foreign_assistance_note(con) -> None:
    probes = [
        "https://foreignassistance.gov/data-api/complete-data.json?per_page=1&page=1&funding_agency_acronym=USAID",
        "https://api.foreignassistance.gov/data-api/complete-data.json?per_page=1&page=1",
    ]
    notes = []
    for url in probes:
        try:
            response = browser_get(url, timeout=40)
            notes.append(f"{url} -> {response.status_code} {response.headers.get('content-type')} {len(response.content)} bytes")
        except Exception as exc:
            notes.append(f"{url} -> error {exc}")
    con.execute(
        "INSERT INTO source_notes VALUES (?, ?, ?)",
        [
            "foreignassistance",
            "foreignassistance",
            "ForeignAssistance.gov's current site is a client application. The legacy OverseasLoansGrants "
            "path and the OpenAPI paths embedded in the site bundle did not return a recipient-level extract "
            "in this run. Award-level figures in the app come from USAspending. Probe results: " + " | ".join(notes),
        ],
    )


def load_award_data(con, refresh: bool = False) -> None:
    _foreign_assistance_note(con)
    entities = con.execute(
        """
        SELECT e.entity_id, e.name, e.kind, count(DISTINCT m.mention_id) AS mentions
        FROM entities e
        JOIN mentions m ON m.entity_id = e.entity_id
        WHERE e.resolve_awards
        GROUP BY 1, 2, 3
        ORDER BY mentions DESC
        """
    ).fetchall()
    pattern = [row for row in entities if row[2] == "organization_pattern"][:40]
    curated = [row for row in entities if row[2] != "organization_pattern"]
    selected = curated + pattern
    print(f"[awards] resolving {len(curated)} curated entities and {len(pattern)} pattern entities", flush=True)
    loaded_recipients: set[str] = set()
    for entity_id, name, kind, mentions in selected:
        org = GAZETTEER_BY_ID.get(entity_id)
        if org is None:
            org = {
                "name": name,
                "search": [name],
                "recipient_patterns": [],
            }
        names = _accepted_names(org, refresh)
        print(f"[awards] {name} mentions={mentions} recipients={names}", flush=True)
        if not names:
            con.execute(
                """
                INSERT INTO entity_matches VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                [
                    f"none-{entity_id}",
                    entity_id,
                    None,
                    None,
                    None,
                    "no_usaspending_recipient",
                    0.0,
                    False,
                    "Autocomplete and the award-count endpoint returned no USAID recipient under the stated name rules.",
                ],
            )
            continue
        method = "exact_name" if kind != "organization_pattern" and any(_norm(n) == _norm(name) for n in names) else "alias"
        if kind == "organization_pattern":
            method = "pattern_exact_name"
        confidence = 0.95 if method == "exact_name" else 0.85 if method == "alias" else 0.90
        # Several legal names for one file entity stay separate and are labeled.
        if len(names) > 1 and method == "alias":
            confidence = 0.85
        include = confidence >= TOTALS_CONFIDENCE
        for recipient_name in names:
            sample_uei = None
            for role in ("awarding", "funding"):
                for item in _page_awards(con, recipient_name, role, refresh):
                    _insert_award(con, item)
                    sample_uei = sample_uei or item.get("Recipient UEI")
            if role == "funding":
                pass
            key = _recipient_key(recipient_name, sample_uei)
            # Rebuild the key from stored awards so UEI wins once known.
            stored = con.execute(
                """
                SELECT recipient_uei FROM awards
                WHERE upper(recipient_name) = upper(?) AND recipient_uei IS NOT NULL
                LIMIT 1
                """,
                [recipient_name],
            ).fetchone()
            uei = stored[0] if stored else sample_uei
            key = _recipient_key(recipient_name, uei)
            match_id = hashlib.sha1(f"{entity_id}|{key}".encode()).hexdigest()[:20]
            already = con.execute(
                "SELECT 1 FROM entity_matches WHERE match_id = ?",
                [match_id],
            ).fetchone()
            if already:
                # Two legal-name strings can share one UEI. Keep a single match row.
                continue
            con.execute(
                "INSERT INTO entity_matches VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                [
                    match_id,
                    entity_id,
                    recipient_name,
                    uei,
                    key,
                    method,
                    confidence,
                    include,
                    f"USAspending recipient name matched gazetteer rule for entity '{name}'. Search window {AWARD_WINDOW_START} to {AWARD_WINDOW_END}. Agency filter {AWARDING_AGENCY}.",
                ],
            )
            if recipient_name not in loaded_recipients:
                loaded_recipients.add(recipient_name)
                con.execute("DELETE FROM obligations_by_year WHERE recipient_key = ?", [key])
                _spending_over_time(con, recipient_name, key, refresh, uei)
                _subawards_as_subrecipient(con, recipient_name, refresh)
    _spot_check(con)
    _link_identifiers(con)
    fetch_unexpanded_subawards(con, refresh=refresh)
    backfill_awarding_offices(con)
    apply_subaward_dedupe(con)
    write_public_notes(con)


def resolve_recipient(con, entity_id: str, refresh: bool = False) -> list[str]:
    """Resolve one gazetteer entity and store its USAID awards.

    Used to add a recipient that the name rules previously missed without
    re-downloading every other recipient.
    """
    org = GAZETTEER_BY_ID.get(entity_id)
    if org is None:
        raise KeyError(entity_id)
    row = con.execute(
        "SELECT name, kind FROM entities WHERE entity_id = ?",
        [entity_id],
    ).fetchone()
    name = row[0] if row else org["name"]
    kind = row[1] if row else "organization"
    names = _accepted_names(org, refresh)
    print(f"[awards] resolve {name} recipients={names}", flush=True)
    con.execute(
        """
        DELETE FROM entity_matches
        WHERE entity_id = ? AND method = 'no_usaspending_recipient'
        """,
        [entity_id],
    )
    if not names:
        con.execute(
            "INSERT INTO entity_matches VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [
                f"none-{entity_id}",
                entity_id,
                None,
                None,
                None,
                "no_usaspending_recipient",
                0.0,
                False,
                "Autocomplete and the award-count endpoint returned no USAID recipient under the stated name rules.",
            ],
        )
        return []
    method = (
        "exact_name"
        if kind != "organization_pattern" and any(_norm(item) == _norm(name) for item in names)
        else "alias"
    )
    if kind == "organization_pattern":
        method = "pattern_exact_name"
    confidence = 0.95 if method == "exact_name" else 0.85 if method == "alias" else 0.90
    if len(names) > 1 and method == "alias":
        confidence = 0.85
    include = confidence >= TOTALS_CONFIDENCE
    loaded: set[str] = set()
    for recipient_name in names:
        sample_uei = None
        for role in ("awarding", "funding"):
            for item in _page_awards(con, recipient_name, role, refresh):
                _insert_award(con, item)
                sample_uei = sample_uei or item.get("Recipient UEI")
        stored = con.execute(
            """
            SELECT recipient_uei FROM awards
            WHERE upper(recipient_name) = upper(?) AND recipient_uei IS NOT NULL
            LIMIT 1
            """,
            [recipient_name],
        ).fetchone()
        uei = stored[0] if stored else sample_uei
        key = _recipient_key(recipient_name, uei)
        match_id = hashlib.sha1(f"{entity_id}|{key}".encode()).hexdigest()[:20]
        already = con.execute(
            "SELECT 1 FROM entity_matches WHERE match_id = ?",
            [match_id],
        ).fetchone()
        if not already:
            con.execute(
                "INSERT INTO entity_matches VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                [
                    match_id,
                    entity_id,
                    recipient_name,
                    uei,
                    key,
                    method,
                    confidence,
                    include,
                    (
                        f"USAspending recipient name matched gazetteer rule for entity '{name}'. "
                        f"Search window {AWARD_WINDOW_START} to {AWARD_WINDOW_END}. Agency filter {AWARDING_AGENCY}."
                    ),
                ],
            )
        if recipient_name not in loaded:
            loaded.add(recipient_name)
            con.execute("DELETE FROM obligations_by_year WHERE recipient_key = ?", [key])
            _spending_over_time(con, recipient_name, key, refresh, uei)
            _subawards_as_subrecipient(con, recipient_name, refresh)
    return names


def resolve_pattern_entities(con, refresh: bool = False) -> None:
    """Re-check file-extracted organization names with the folded name rule.

    These entities have no gazetteer regex. A name is accepted only when the
    folded words are the same, so a leading 'The' matches and a longer different
    name does not.
    """
    rows = con.execute(
        """
        SELECT entity_id, name FROM entities
        WHERE kind = 'organization_pattern'
        ORDER BY name
        """
    ).fetchall()
    for entity_id, name in rows:
        org = {"name": name, "search": [name], "recipient_patterns": []}
        names = _accepted_names(org, refresh)
        print(f"[awards] pattern {name} recipients={names}", flush=True)
        if not names:
            continue
        for recipient_name in names:
            sample_uei = None
            for role in ("awarding", "funding"):
                for item in _page_awards(con, recipient_name, role, refresh):
                    _insert_award(con, item)
                    sample_uei = sample_uei or item.get("Recipient UEI")
            stored = con.execute(
                """
                SELECT recipient_uei FROM awards
                WHERE upper(recipient_name) = upper(?) AND recipient_uei IS NOT NULL
                LIMIT 1
                """,
                [recipient_name],
            ).fetchone()
            uei = stored[0] if stored else sample_uei
            key = _recipient_key(recipient_name, uei)
            match_id = hashlib.sha1(f"{entity_id}|{key}".encode()).hexdigest()[:20]
            if con.execute("SELECT 1 FROM entity_matches WHERE match_id = ?", [match_id]).fetchone():
                continue
            con.execute(
                "INSERT INTO entity_matches VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                [
                    match_id,
                    entity_id,
                    recipient_name,
                    uei,
                    key,
                    "pattern_exact_name",
                    0.90,
                    True,
                    (
                        f"Folded legal name matched '{name}'. '&', 'and', punctuation, a leading 'The', "
                        f"and a parenthetical acronym are treated as the same name. "
                        f"Search window {AWARD_WINDOW_START} to {AWARD_WINDOW_END}."
                    ),
                ],
            )


def coalesce_blank_ueis(con) -> int:
    """Give a blank-UEI award the UEI already stored on the same recipient name.

    Only an exact name with exactly one known UEI is filled. Two UEIs that fold
    to the same words stay separate.
    """
    rows = con.execute(
        """
        WITH named AS (
            SELECT upper(trim(regexp_replace(recipient_name, '\\s+', ' ', 'g'))) AS name_key,
                   recipient_uei
            FROM awards
            WHERE recipient_uei IS NOT NULL AND trim(recipient_uei) <> ''
        ),
        single AS (
            SELECT name_key, any_value(recipient_uei) AS uei
            FROM named
            GROUP BY name_key
            HAVING count(DISTINCT recipient_uei) = 1
        )
        SELECT a.generated_internal_id, s.uei, a.recipient_name
        FROM awards a
        JOIN single s
          ON s.name_key = upper(trim(regexp_replace(a.recipient_name, '\\s+', ' ', 'g')))
        WHERE a.recipient_uei IS NULL OR trim(a.recipient_uei) = ''
        """
    ).fetchall()
    for generated_id, uei, name in rows:
        con.execute(
            """
            UPDATE awards
            SET recipient_uei = ?, recipient_key = ?
            WHERE generated_internal_id = ?
            """,
            [uei, _recipient_key(name, uei), generated_id],
        )
    if rows:
        print(f"[awards] filled {len(rows)} blank UEIs from the same legal name", flush=True)
    return len(rows)


def link_same_name_keys(con) -> int:
    """Give every UEI on an already accepted legal name its own match.

    Award paging stores each UEI as its own recipient. The first match used to
    keep only one of those keys, so a second registration was loaded and then
    left out of the totals.
    """
    rows = con.execute(
        """
        SELECT em.entity_id, a.recipient_name, a.recipient_uei, a.recipient_key,
               any_value(em.method), any_value(em.confidence)
        FROM entity_matches em
        JOIN awards a
          ON upper(trim(regexp_replace(a.recipient_name, '\\s+', ' ', 'g')))
           = upper(trim(regexp_replace(em.recipient_name, '\\s+', ' ', 'g')))
        WHERE em.include_in_totals
          AND a.recipient_key IS NOT NULL
          AND NOT EXISTS (
              SELECT 1 FROM entity_matches existing
              WHERE existing.entity_id = em.entity_id
                AND existing.recipient_key = a.recipient_key
          )
        GROUP BY em.entity_id, a.recipient_name, a.recipient_uei, a.recipient_key
        """
    ).fetchall()
    for entity_id, name, uei, key, method, confidence in rows:
        match_id = hashlib.sha1(f"{entity_id}|{key}".encode()).hexdigest()[:20]
        con.execute(
            "INSERT INTO entity_matches VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [
                match_id,
                entity_id,
                name,
                uei,
                key,
                method,
                confidence,
                True,
                f"Same legal name as an included recipient, separate UEI {uei or 'none'}.",
            ],
        )
    if rows:
        print(f"[awards] linked {len(rows)} additional UEIs on names already included", flush=True)
    return len(rows)


def drop_repeated_uei_spending(con) -> int:
    """Drop a UEI spending series that repeats another UEI of the same legal name.

    USAspending's recipient search on a second UEI can return the first registration's
    transactions. Adding both series would count those transactions twice.
    """
    rows = con.execute(
        """
        SELECT recipient_key, recipient_name, fiscal_year, aggregated_amount
        FROM obligations_by_year
        """
    ).fetchall()
    by_key: dict[str, dict] = {}
    names: dict[str, str] = {}
    for key, name, year, amount in rows:
        by_key.setdefault(key, {})[year] = float(amount or 0)
        names[key] = name
    grouped: dict[str, list[str]] = {}
    for key, name in names.items():
        grouped.setdefault(" ".join((name or "").upper().split()), []).append(key)
    drop: list[str] = []
    for keys in grouped.values():
        if len(keys) < 2:
            continue
        ranked = sorted(keys, key=lambda key: sum(by_key[key].values()), reverse=True)
        keeper = ranked[0]
        keep_years = by_key[keeper]
        for key in ranked[1:]:
            years = set(keep_years) | set(by_key[key])
            compared = [year for year in years if abs(keep_years.get(year, 0)) > 1 or abs(by_key[key].get(year, 0)) > 1]
            if len(compared) < 5:
                continue
            equal = sum(1 for year in compared if abs(keep_years.get(year, 0) - by_key[key].get(year, 0)) <= 1)
            if equal / len(compared) >= 0.8:
                drop.append(key)
    for key in drop:
        con.execute("DELETE FROM obligations_by_year WHERE recipient_key = ?", [key])
    if drop:
        print(f"[spending] dropped {len(drop)} repeated UEI series: {', '.join(drop)}", flush=True)
    return len(drop)


def refresh_spending_over_time(con, refresh: bool = False) -> None:
    """Replace fiscal-year aggregates with a UEI search when the recipient has one."""
    recipients = con.execute(
        """
        SELECT recipient_key,
               arg_max(recipient_name, award_amount) AS recipient_name,
               arg_max(recipient_uei, award_amount) AS recipient_uei
        FROM awards
        WHERE recipient_key IN (
            SELECT recipient_key FROM entity_matches WHERE include_in_totals AND recipient_key IS NOT NULL
        )
        GROUP BY recipient_key
        """
    ).fetchall()
    print(f"[spending] refreshing fiscal-year totals for {len(recipients)} recipients", flush=True)
    for key, name, uei in recipients:
        con.execute("DELETE FROM obligations_by_year WHERE recipient_key = ?", [key])
        # A name search is not limited to that exact string. Without a UEI the
        # fiscal-year total would mix in a different legal entity.
        if not uei:
            continue
        _spending_over_time(con, name, key, refresh, uei)
    drop_repeated_uei_spending(con)


def _pull_subaward_pages(generated_id: str, refresh: bool) -> dict:
    pages = []
    page = 1
    complete = False
    note = "no subaward pages returned"
    try:
        while page <= 30:
            payload = {
                "order": "desc",
                "limit": 100,
                "page": page,
                "sort": "amount",
                "award_id": generated_id,
            }
            status, body, query_id = _post("/api/v2/subawards/", payload, refresh)
            pages.append((query_id, status, body, payload))
            if status != 200 or not isinstance(body, dict):
                note = f"page {page} returned {status}"
                complete = False
                break
            results = body.get("results") or []
            meta = body.get("page_metadata") or {}
            if not meta.get("hasNext") or not results:
                complete = True
                note = "pagination finished"
                break
            page += 1
        else:
            complete = False
            note = "stopped at 30 pages"
    except Exception as exc:
        complete = False
        note = f"error {exc}"[:500]
    return {"pages": pages, "complete": complete, "note": note}


def _store_subaward_pages(con, generated_id: str, prime_award_id: str, prime_name: str, pulled: dict) -> None:
    fetched = 0
    for query_id, status, body, payload in pulled["pages"]:
        _record_query(con, query_id, "/api/v2/subawards/", payload, status, generated_id)
        if status != 200 or not isinstance(body, dict):
            break
        fetched += 1
        for row in body.get("results") or []:
            sub_id = row.get("subaward_number")
            amount = row.get("amount")
            action = row.get("action_date")
            sub_name = row.get("recipient_name")
            report_id = row.get("id")
            identity = report_id if report_id is not None else f"{sub_id}|{sub_name}|{amount}|{action}|{row.get('description')}"
            key = hashlib.sha1(f"{generated_id}|{identity}".encode()).hexdigest()[:20]
            con.execute(
                """
                INSERT INTO subawards (
                    subaward_key, prime_generated_internal_id, prime_award_id, prime_recipient_name,
                    subaward_id, subrecipient_name, amount, action_date, description,
                    source, source_url, query_id
                )
                SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
                WHERE NOT EXISTS (SELECT 1 FROM subawards WHERE subaward_key = ?)
                """,
                [
                    key,
                    generated_id,
                    prime_award_id,
                    prime_name,
                    sub_id,
                    sub_name,
                    amount,
                    action,
                    row.get("description"),
                    "prime_award_subawards",
                    f"https://www.usaspending.gov/award/{generated_id}",
                    query_id,
                    key,
                ],
            )
    if not pulled["complete"]:
        return
    con.execute("DELETE FROM subaward_fetches WHERE generated_internal_id = ?", [generated_id])
    con.execute(
        "INSERT INTO subaward_fetches VALUES (?, ?, ?, ?)",
        [generated_id, fetched, True, pulled["note"]],
    )


def fetch_unexpanded_subawards(con, refresh: bool = False, workers: int = 6) -> int:
    """Request prime subaward pages for every award that does not yet have a finished pull."""
    con.execute("DELETE FROM subaward_fetches WHERE NOT coalesce(complete, false)")
    pending = con.execute(
        """
        SELECT a.generated_internal_id, a.award_id, a.recipient_name
        FROM awards a
        WHERE NOT EXISTS (
            SELECT 1 FROM subaward_fetches f
            WHERE f.generated_internal_id = a.generated_internal_id
              AND coalesce(f.complete, false)
        )
        """
    ).fetchall()
    print(f"[subawards] fetching pages for {len(pending)} primes", flush=True)
    if not pending:
        return 0
    done = 0
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = {
            pool.submit(_pull_subaward_pages, generated_id, refresh): (generated_id, award_id, recipient_name)
            for generated_id, award_id, recipient_name in pending
        }
        for future in as_completed(futures):
            generated_id, award_id, recipient_name = futures[future]
            pulled = future.result()
            _store_subaward_pages(con, generated_id, award_id or "", recipient_name or "", pulled)
            done += 1
            if done == 1 or done % 25 == 0 or done == len(pending):
                print(f"[subawards] stored {done}/{len(pending)} complete={pulled['complete']}", flush=True)
    return done


def _award_detail(generated_id: str) -> dict:
    key = f"award-detail-{generated_id}"
    with _cache_lock:
        cached = _cache_get(key)
    if isinstance(cached, dict) and isinstance(cached.get("body"), dict) and cached.get("status") not in {0, None}:
        return cached["body"]
    import urllib.error
    import urllib.request

    request = urllib.request.Request(
        f"{API}/api/v2/awards/{generated_id}/",
        headers={"Accept": "application/json", "User-Agent": "usaid-files-ledger/1.0"},
    )
    status = 0
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            body = json.load(response)
            status = getattr(response, "status", 200)
    except urllib.error.HTTPError as exc:
        status = exc.code
        body = {"error": exc.read().decode("utf-8", "replace")[:500]}
    except Exception as exc:
        body = {"error": str(exc)}
        status = 0
    if status != 0:
        with _cache_lock:
            _cache_put(key, {"status": status, "body": body})
    return body if isinstance(body, dict) else {}


def _office_name(detail: dict, agency_key: str) -> str | None:
    agency = detail.get(agency_key)
    if not isinstance(agency, dict):
        return None
    name = agency.get("office_agency_name")
    if not isinstance(name, str):
        return None
    name = " ".join(name.split())
    return name or None


def backfill_awarding_offices(con, workers: int = 8) -> tuple[int, int]:
    """Fill Awarding Office from award detail. The search field is blank on these awards."""
    pending = [
        row[0]
        for row in con.execute(
            """
            SELECT generated_internal_id FROM awards
            WHERE nullif(trim(awarding_office), '') IS NULL
            """
        ).fetchall()
    ]
    print(f"[offices] fetching award detail for {len(pending)} awards", flush=True)
    filled = 0
    if not pending:
        total = con.execute("SELECT count(*) FROM awards").fetchone()[0]
        populated = con.execute(
            "SELECT count(*) FROM awards WHERE nullif(trim(awarding_office), '') IS NOT NULL"
        ).fetchone()[0]
        return populated, total
    updates: list[tuple] = []
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = {pool.submit(_award_detail, generated_id): generated_id for generated_id in pending}
        done = 0
        for future in as_completed(futures):
            generated_id = futures[future]
            detail = future.result()
            awarding = _office_name(detail, "awarding_agency")
            funding = _office_name(detail, "funding_agency")
            if awarding or funding:
                updates.append((awarding, funding, generated_id))
            done += 1
            if done % 100 == 0 or done == len(pending):
                print(f"[offices] read {done}/{len(pending)}", flush=True)
    if updates:
        con.executemany(
            """
            UPDATE awards
            SET awarding_office = ?, funding_office = coalesce(?, funding_office)
            WHERE generated_internal_id = ?
            """,
            updates,
        )
    filled = con.execute(
        "SELECT count(*) FROM awards WHERE nullif(trim(awarding_office), '') IS NOT NULL"
    ).fetchone()[0]
    total = con.execute("SELECT count(*) FROM awards").fetchone()[0]
    print(f"[offices] awarding office populated on {filled} of {total}", flush=True)
    return filled, total


def ensure_subaward_columns(con) -> None:
    columns = {row[0] for row in con.execute("DESCRIBE subawards").fetchall()}
    if "counts_in_total" not in columns:
        con.execute("ALTER TABLE subawards ADD COLUMN counts_in_total BOOLEAN")
    if "dedupe_status" not in columns:
        con.execute("ALTER TABLE subawards ADD COLUMN dedupe_status VARCHAR")


def _canon_subaward_id(subaward_id: str | None, subaward_key: str) -> str:
    raw = "".join((subaward_id or "").upper().split())
    if not raw:
        return f"KEY:{subaward_key}"
    stripped = raw.lstrip("0")
    return stripped or raw


def _subaward_rows(con) -> list[dict]:
    columns = [
        "subaward_key",
        "prime_generated_internal_id",
        "subaward_id",
        "subrecipient_name",
        "amount",
        "action_date",
        "description",
        "source",
    ]
    return [
        dict(zip(columns, row))
        for row in con.execute(
            """
            SELECT subaward_key, prime_generated_internal_id, subaward_id, subrecipient_name,
                   amount, action_date, description, source
            FROM subawards
            """
        ).fetchall()
    ]


def classify_subaward_rows(rows: list[dict], replace_ratio: float = 0.8) -> dict[str, tuple[bool, str]]:
    """Decide which FFATA lines belong in a subaward total.

    2 CFR 170 says a report states the total amount of the subaward. A later
    positive amount at least `replace_ratio` of the running total replaces it.
    A smaller positive amount is an incremental action and is added. A negative
    amount is a deobligation and is added, so a trailing negative does not erase
    the earlier total. A zero does not change the total. An exact repeat of the
    same amount on the same day is one report. USAspending's total_subaward_amount
    is the sum of every stored line; this classification matches that sum when the
    lines are already one action each, and it does not add cumulative restatements.
    """
    status: dict[str, tuple[bool, str]] = {}
    groups: dict[tuple, list[dict]] = {}
    for row in rows:
        raw_id = "".join((row.get("subaward_id") or "").upper().split())
        if raw_id == "VOID":
            status[row["subaward_key"]] = (False, "excluded")
            continue
        sub_name = " ".join((row.get("subrecipient_name") or "").upper().split())
        key = (
            row.get("prime_generated_internal_id"),
            row.get("source"),
            _canon_subaward_id(row.get("subaward_id"), row["subaward_key"]),
            sub_name,
        )
        groups.setdefault(key, []).append(row)

    counted_rows: list[dict] = []
    for grouped in groups.values():
        ordered = sorted(
            grouped,
            key=lambda item: (
                item.get("action_date") is None,
                str(item.get("action_date") or ""),
                float(item.get("amount") or 0),
                item["subaward_key"],
            ),
        )
        unique: list[dict] = []
        seen: set[tuple] = set()
        for item in ordered:
            signature = (round(float(item.get("amount") or 0), 2), str(item.get("action_date")))
            if signature in seen:
                status[item["subaward_key"]] = (False, "exact_duplicate")
                continue
            seen.add(signature)
            unique.append(item)
        counted: list[dict] = []
        current = 0.0
        started = False
        for item in unique:
            amount = float(item.get("amount") or 0)
            if amount == 0:
                status[item["subaward_key"]] = (False, "ignored_zero")
                continue
            if not started:
                counted = [item]
                current = amount
                started = True
                continue
            if amount < 0 or current <= 0 or amount + 1e-6 < current * replace_ratio:
                counted.append(item)
                current += amount
                continue
            for previous in counted:
                status[previous["subaward_key"]] = (False, "older_revision")
            counted = [item]
            current = amount
        for item in counted:
            status[item["subaward_key"]] = (True, "counted")
            counted_rows.append(item)

    # Same description, amount, day, and subrecipient under two subaward numbers is one report.
    bundles: dict[tuple, list[dict]] = {}
    for item in counted_rows:
        description = " ".join((item.get("description") or "").upper().split())
        if not description:
            continue
        bundle = (
            item.get("prime_generated_internal_id"),
            item.get("source"),
            " ".join((item.get("subrecipient_name") or "").upper().split()),
            round(float(item.get("amount") or 0), 2),
            str(item.get("action_date")),
            description,
        )
        bundles.setdefault(bundle, []).append(item)
    for bundled in bundles.values():
        if len(bundled) < 2:
            continue
        bundled.sort(key=lambda item: item["subaward_key"])
        for item in bundled[1:]:
            status[item["subaward_key"]] = (False, "exact_duplicate")
    return status


def apply_subaward_dedupe(con) -> None:
    """Mark the lines that add up to one total per subaward number and subrecipient.

    Only prime-award lines enter that total. The subrecipient search repeats some
    of the same reports from the other side and is not added again.
    """
    ensure_subaward_columns(con)
    rows = _subaward_rows(con)
    flags = classify_subaward_rows(rows)
    source_by_key = {row["subaward_key"]: row.get("source") for row in rows}
    updates = []
    for key, (counts, label) in flags.items():
        if source_by_key.get(key) != "prime_award_subawards":
            counts = False
            if label == "counted":
                label = "subrecipient_search"
        updates.append((counts, label, key))
    con.executemany(
        """
        UPDATE subawards
        SET counts_in_total = ?, dedupe_status = ?
        WHERE subaward_key = ?
        """,
        updates,
    )
    counted = con.execute("SELECT count(*) FROM subawards WHERE counts_in_total").fetchone()[0]
    print(f"[subawards] {counted} lines count toward totals", flush=True)


def write_public_notes(con) -> None:
    awards = con.execute("SELECT count(*) FROM awards").fetchone()[0]
    complete = con.execute(
        "SELECT count(*) FROM subaward_fetches WHERE coalesce(complete, false)"
    ).fetchone()[0]
    prime_lines = con.execute(
        "SELECT count(*) FROM subawards WHERE source = 'prime_award_subawards'"
    ).fetchone()[0]
    raw_amount = con.execute(
        """
        SELECT coalesce(sum(amount), 0) FROM subawards
        WHERE source = 'prime_award_subawards'
          AND coalesce(amount, 0) > 0
          AND upper(coalesce(subaward_id, '')) <> 'VOID'
        """
    ).fetchone()[0]
    deduped_amount = con.execute(
        """
        SELECT coalesce(sum(amount), 0) FROM subawards
        WHERE source = 'prime_award_subawards' AND counts_in_total
        """
    ).fetchone()[0]
    counted = con.execute(
        """
        SELECT count(*) FROM subawards
        WHERE source = 'prime_award_subawards' AND counts_in_total
        """
    ).fetchone()[0]
    with_office = con.execute(
        "SELECT count(*) FROM awards WHERE nullif(trim(awarding_office), '') IS NOT NULL"
    ).fetchone()[0]
    con.execute(
        """
        DELETE FROM source_notes
        WHERE note_id IN ('subaward-scope', 'subaward-dedupe', 'awarding-office')
        """
    )
    con.execute(
        "INSERT INTO source_notes VALUES (?, ?, ?)",
        [
            "subaward-scope",
            "subawards",
            (
                f"Prime-to-subrecipient lines were requested for all {awards} loaded prime awards. "
                f"{complete} of those requests finished. {prime_lines} prime-subaward rows are stored. "
                "Subawards where a named recipient is the sub-awardee come from a separate USAspending search. "
                "Amounts of 0 and subaward ids of VOID are stored and left out of the counted total."
            ),
        ],
    )
    con.execute(
        "INSERT INTO source_notes VALUES (?, ?, ?)",
        [
            "subaward-dedupe",
            "subawards",
            (
                "A FFATA report is supposed to state the total amount of that subaward. "
                "For each prime, subaward number, and subrecipient, a later positive amount that is at least "
                "80 percent of the running total replaces it. A smaller positive amount is added. A negative "
                "amount is added as a deobligation, so a trailing negative or zero does not erase the subaward. "
                "A leading zero in the subaward number does not make a second subaward. An exact duplicate is "
                "another row with the same amount and action date. "
                f"Positive prime-subaward lines sum to {raw_amount} as filed and {deduped_amount} after that rule "
                f"({counted} counted rows). USAspending's total_subaward_amount adds every stored line, including "
                "cumulative restatements. The flow diagram uses the counted amount. Both figures are shown."
            ),
        ],
    )
    con.execute(
        "INSERT INTO source_notes VALUES (?, ?, ?)",
        [
            "awarding-office",
            "awarding_office",
            (
                "USAspending's award search returns Awarding Office blank for these awards. "
                f"The office stored here is awarding_agency.office_agency_name from GET /api/v2/awards/{{id}}/. "
                f"It is populated on {with_office} of {awards} prime awards. Funding Office is the same field "
                "on funding_agency when the detail record has it."
            ),
        ],
    )
