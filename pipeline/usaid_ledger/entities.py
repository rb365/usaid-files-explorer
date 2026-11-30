"""Extract cited entities and figures from page text and spreadsheet cells.

Nothing in this module assigns a dollar value to an award. Dollar figures found
in a document are stored as document statements, with a null amount when the
wording is approximate.
"""

from __future__ import annotations

import hashlib
import re
from datetime import datetime

import pycountry

from usaid_ledger.gazetteer import ORGANIZATIONS, PATTERN_STOP, PEOPLE, PROGRAMS

MONTHS = (
    r"Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|"
    r"Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?"
)
DATE_RES = [
    re.compile(rf"\b(?:{MONTHS})\.?\s+\d{{1,2}},\s+\d{{4}}\b", re.I),
    re.compile(r"\b\d{4}-\d{2}-\d{2}\b"),
    re.compile(r"\b\d{1,2}/\d{1,2}/\d{4}\b"),
]
AMOUNT_RE = re.compile(
    r"(?i)(?P<prefix>\b(?:up to|more than|over|about|approximately|roughly|nearly|around)\s+)?"
    r"(?<![A-Za-z0-9])(?:US\s*)?(?:\$|USD\s*)\s*"
    r"(?P<num>\d{1,3}(?:,\d{3})+|\d+)(?:\.(?P<frac>\d{1,4}))?"
    r"(?P<letter>[A-Za-z])?"
    r"(?:\s*(?P<word>trillion|billion|million|thousand))?"
)
REDACTION_RE = re.compile(
    r"\[(?:redacted)[^\]]*\]"
    r"|\(b\)\(\d+\)(?:\([a-z]\))?"
    r"|(?:█|■|▮|▪){3,}"
    r"|\b(?:name|email address|email|phone number|phone)\s+redacted\b",
    re.I,
)
AID_RE = re.compile(r"\bAID(?:[-\s][A-Z0-9]{1,}){1,}[A-Z0-9-]*\b", re.I)
PIID_RE = re.compile(r"\b72\d{2}[A-Z][A-Z0-9]{5,}\b")
ORG_RE = re.compile(
    r"\b([A-Z][A-Za-z0-9&'’.\-]+(?:\s+(?:of|for|the|and|&)\s+[A-Z][A-Za-z0-9&'’.\-]+|\s+[A-Z][A-Za-z0-9&'’.\-]+){0,4})"
    r"\s+(Inc\.|LLC|L\.L\.C\.|Ltd\.|Foundation|Institute|University|Corporation|Corp\.)\b"
)
TITLE_NAME_RE = re.compile(
    r"\b(?:Administrator|Deputy Administrator|Ambassador|President|CEO|Director|Senior Advisor)\s+"
    r"([A-Z][a-z]+(?:\s+[A-Z][a-z'’\-]+){1,2})\b"
)
HEADER_NAME_RE = re.compile(
    r"(?m)^(?:From|To|Cc)\s*:\s*([A-Z][a-z]+(?:\s+[A-Z][a-z'’\-]+){1,2})\b"
)
VAGUE = {"about", "approximately", "roughly", "nearly", "around"}
AMBIGUOUS_COUNTRIES = {"United States", "Georgia", "Jordan", "Chad", "Guinea", "Niger"}
MAGNITUDE = {
    "thousand": 1_000,
    "k": 1_000,
    "million": 1_000_000,
    "m": 1_000_000,
    "billion": 1_000_000_000,
    "b": 1_000_000_000,
    "trillion": 1_000_000_000_000,
    "t": 1_000_000_000_000,
}


def _slug(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug[:80] or "unnamed"


def _quote(text: str, start: int, end: int) -> str:
    snippet = text[max(0, start - 160) : min(len(text), end + 160)]
    return re.sub(r"\s+", " ", snippet).strip()[:500]


def _mention_id(*parts: object) -> str:
    raw = "|".join("" if part is None else str(part) for part in parts)
    return hashlib.sha1(raw.encode("utf-8")).hexdigest()[:16]


def _phrase_pattern(alias: str, case: str) -> re.Pattern[str]:
    if alias == "Meta":
        return re.compile(r"(?<![A-Za-z])Meta(?!data)\b")
    body = r"\s+".join(re.escape(part) for part in alias.split())
    flags = 0 if case in {"upper", "sensitive"} else re.I
    return re.compile(rf"(?<![A-Za-z0-9]){body}(?![A-Za-z0-9])", flags)


def _compiled_gazetteer() -> list[tuple[dict, re.Pattern[str], str]]:
    compiled = []
    for org in ORGANIZATIONS:
        for alias, case in org["aliases"]:
            compiled.append((org, _phrase_pattern(alias, case), "gazetteer"))
    for program in PROGRAMS:
        entity = {
            "id": program["id"],
            "name": program["name"],
            "kind": "program",
            "resolve": False,
            "entity_type": "program",
        }
        for alias, case in program["aliases"]:
            compiled.append((entity, _phrase_pattern(alias, case), "gazetteer"))
    for person in PEOPLE:
        entity = {
            "id": _slug(person),
            "name": person,
            "kind": "person",
            "resolve": False,
            "entity_type": "person",
        }
        compiled.append((entity, _phrase_pattern(person, "any"), "gazetteer"))
    return compiled


GAZETTEER = _compiled_gazetteer()


def _country_patterns() -> list[tuple[str, re.Pattern[str], bool]]:
    names = set()
    for country in pycountry.countries:
        names.add(country.name)
        official = getattr(country, "official_name", None)
        if official:
            names.add(official)
    # Longer names first so "Guinea-Bissau" wins over a later short name.
    ordered = sorted(names, key=len, reverse=True)
    patterns = []
    for name in ordered:
        if len(name) < 4:
            continue
        body = r"\s+".join(re.escape(part) for part in name.split())
        patterns.append(
            (
                name,
                re.compile(rf"(?<![A-Za-z]){body}(?![A-Za-z])"),
                name in AMBIGUOUS_COUNTRIES,
            )
        )
    return patterns


COUNTRIES = _country_patterns()


def _parse_date(raw: str):
    candidates = [raw.replace(".", "")]
    formats = ["%B %d, %Y", "%b %d, %Y", "%Y-%m-%d", "%m/%d/%Y", "%m/%d/%Y"]
    for candidate in candidates:
        for fmt in formats:
            try:
                return datetime.strptime(candidate, fmt).date()
            except ValueError:
                continue
    return None


def _add_mention(bucket, entity, doc_id, page, sheet, row, start, end, text, extractor, ambiguous=False, quote=None):
    entity_type = entity.get("entity_type") or (
        "person" if entity.get("kind") == "person" else "program" if entity.get("kind") == "program" else "organization"
    )
    entity_id = f"{entity_type}:{entity['id']}"
    bucket["entities"][entity_id] = {
        "entity_id": entity_id,
        "entity_type": entity_type,
        "name": entity["name"],
        "kind": entity.get("kind") or entity_type,
        "resolve_awards": bool(entity.get("resolve")),
    }
    bucket["mentions"].append(
        {
            "mention_id": _mention_id(entity_id, doc_id, page, sheet, row, start, end, extractor),
            "entity_id": entity_id,
            "doc_id": doc_id,
            "page_number": page,
            "sheet_name": sheet,
            "row_number": row,
            "char_start": start,
            "char_end": end,
            "quote": quote if quote is not None else _quote(text, start, end),
            "extractor": extractor,
            "ambiguous": ambiguous,
        }
    )


def _scan_text(bucket, text: str, doc_id: str, page, sheet, row) -> None:
    if not text:
        return
    occupied: list[tuple[int, int]] = []

    def overlaps(start: int, end: int) -> bool:
        return any(not (end <= left or start >= right) for left, right in occupied)

    for entity, pattern, extractor in GAZETTEER:
        for match in pattern.finditer(text):
            if overlaps(match.start(), match.end()):
                continue
            occupied.append((match.start(), match.end()))
            _add_mention(bucket, entity, doc_id, page, sheet, row, match.start(), match.end(), text, extractor)

    for name, pattern, ambiguous in COUNTRIES:
        for match in pattern.finditer(text):
            if overlaps(match.start(), match.end()):
                continue
            occupied.append((match.start(), match.end()))
            _add_mention(
                bucket,
                {
                    "id": _slug(name),
                    "name": name,
                    "kind": "country",
                    "resolve": False,
                    "entity_type": "country",
                },
                doc_id,
                page,
                sheet,
                row,
                match.start(),
                match.end(),
                text,
                "country_list",
                ambiguous,
            )

    for match in REDACTION_RE.finditer(text):
        marker = re.sub(r"\s+", " ", match.group(0)).strip()
        _add_mention(
            bucket,
            {
                "id": _slug(marker) or "redacted",
                "name": marker,
                "kind": "redaction",
                "resolve": False,
                "entity_type": "redaction",
            },
            doc_id,
            page,
            sheet,
            row,
            match.start(),
            match.end(),
            text,
            "redaction_marker",
        )

    seen_people = set()
    for pattern in (TITLE_NAME_RE, HEADER_NAME_RE):
        for match in pattern.finditer(text):
            name = match.group(1).strip()
            if name.lower() in PATTERN_STOP or name.lower() in seen_people:
                continue
            if name.split()[0] in {"The", "This", "United", "Agency"}:
                continue
            seen_people.add(name.lower())
            _add_mention(
                bucket,
                {
                    "id": _slug(name),
                    "name": name,
                    "kind": "person",
                    "resolve": False,
                    "entity_type": "person",
                },
                doc_id,
                page,
                sheet,
                row,
                match.start(1),
                match.end(1),
                text,
                "person_pattern",
            )

    for match in ORG_RE.finditer(text):
        name = re.sub(r"\s+", " ", match.group(0)).strip()
        if name.lower() in PATTERN_STOP or len(name) < 8:
            continue
        bucket["pattern_orgs"].append(
            {
                "name": name,
                "doc_id": doc_id,
                "page_number": page,
                "sheet_name": sheet,
                "row_number": row,
                "char_start": match.start(),
                "char_end": match.end(),
                "quote": _quote(text, match.start(), match.end()),
            }
        )

    for match in AMOUNT_RE.finditer(text):
        raw = match.group(0).strip()
        letter = (match.group("letter") or "").lower()
        word = (match.group("word") or "").lower()
        if letter and letter not in MAGNITUDE:
            # "$4D" and similar tokens are not dollar amounts.
            continue
        magnitude = word or letter
        number = float(match.group("num").replace(",", ""))
        frac = match.group("frac")
        if frac:
            number += int(frac) / (10 ** len(frac))
        qualifier = (match.group("prefix") or "").strip().lower() or None
        if magnitude:
            number *= MAGNITUDE[magnitude]
            parse_method = "explicit_magnitude"
        elif frac and len(frac) > 2:
            number = None
            parse_method = "unparsed_fraction"
        else:
            parse_method = "explicit_number"
        amount = None if qualifier in VAGUE or number is None else number
        if qualifier in VAGUE:
            parse_method = "approximate_unparsed"
        lookback = text[max(0, match.start() - 2) : match.start()]
        if "~" in lookback or "≈" in lookback:
            amount = None
            qualifier = qualifier or "about"
            parse_method = "approximate_unparsed"
        after = text[match.end() : match.end() + 32]
        if re.match(
            r"\s*(?:to|and|–|-)\s+(?:\$\s*\d|\d+(?:\.\d+)?\s*(?:trillion|billion|million|thousand|[kmb])\b)",
            after,
            re.I,
        ):
            amount = None
            qualifier = "range"
            parse_method = "range_unparsed"
        bucket["amounts"].append(
            {
                "amount_id": _mention_id("amt", doc_id, page, sheet, row, match.start(), raw),
                "doc_id": doc_id,
                "page_number": page,
                "sheet_name": sheet,
                "row_number": row,
                "raw_text": raw,
                "amount_usd": amount,
                "qualifier": qualifier,
                "parse_method": parse_method,
                "quote": _quote(text, match.start(), match.end()),
            }
        )

    for pattern in DATE_RES:
        for match in pattern.finditer(text):
            raw = match.group(0)
            bucket["dates"].append(
                {
                    "date_id": _mention_id("date", doc_id, page, sheet, row, match.start(), raw),
                    "doc_id": doc_id,
                    "page_number": page,
                    "sheet_name": sheet,
                    "row_number": row,
                    "raw_text": raw,
                    "parsed_date": _parse_date(raw),
                    "quote": _quote(text, match.start(), match.end()),
                }
            )

    for pattern, kind in ((AID_RE, "award_id_candidate"), (PIID_RE, "award_id_candidate")):
        for match in pattern.finditer(text):
            raw = match.group(0)
            normalized = re.sub(r"[^A-Z0-9]", "", raw.upper())
            if len(normalized) < 8:
                continue
            bucket["identifiers"].append(
                {
                    "identifier_id": _mention_id("id", doc_id, page, sheet, row, match.start(), normalized),
                    "doc_id": doc_id,
                    "page_number": page,
                    "sheet_name": sheet,
                    "row_number": row,
                    "identifier_type": kind,
                    "raw_text": raw,
                    "normalized": normalized,
                    "quote": _quote(text, match.start(), match.end()),
                }
            )


def extract_facts(pages: list[dict], cells: list[dict]) -> dict:
    bucket = {
        "entities": {},
        "mentions": [],
        "amounts": [],
        "dates": [],
        "identifiers": [],
        "pattern_orgs": [],
    }
    for page in pages:
        if page.get("extract_method") == "spreadsheet":
            continue
        _scan_text(bucket, page.get("text") or "", page["doc_id"], page.get("page_number"), None, None)
    for cell in cells:
        _scan_text(
            bucket,
            cell["value_text"],
            cell["doc_id"],
            None,
            cell["sheet_name"],
            cell["row_number"],
        )
    counts: dict[str, int] = {}
    for hit in bucket["pattern_orgs"]:
        counts[hit["name"]] = counts.get(hit["name"], 0) + 1
    for hit in bucket["pattern_orgs"]:
        if counts[hit["name"]] < 2:
            continue
        _add_mention(
            bucket,
            {
                "id": _slug(hit["name"]),
                "name": hit["name"],
                "kind": "organization_pattern",
                "resolve": True,
                "entity_type": "organization",
            },
            hit["doc_id"],
            hit["page_number"],
            hit["sheet_name"],
            hit["row_number"],
            hit["char_start"],
            hit["char_end"],
            "",
            "org_suffix",
            quote=hit["quote"],
        )
    return bucket
