"""Download and parse the USAID Files index published at usaid.gov."""

from __future__ import annotations

import hashlib
import html
import json
import re
from datetime import datetime, timezone
from pathlib import Path

from usaid_ledger.config import INDEX_DIR, USAID_HOME, USAID_ORIGIN
from usaid_ledger.http_util import browser_get

RECORD_SPLIT = re.compile(r'<li class="record"')
TITLE_RE = re.compile(r"<button[^>]*>(.*?)<span", re.S)
CATEGORY_RE = re.compile(r'<p class="muted">([^<]*)</p>')
DETAIL_RE = re.compile(r'record-body-inner[^>]*>\s*<p>([^<]*)</p>', re.S)
HREF_RE = re.compile(r'<a class="download"[^>]*href="([^"]+)"')
RECORD_ID_RE = re.compile(r'data-record-id="([^"]+)"')
ZIP_RE = re.compile(r'href="(downloads/usaid-files\.zip[^"]*)"')
NOTICE_RE = re.compile(r"<h1[^>]*>.*?</h1>(.*?)<div class=\"library", re.S)
TAG_RE = re.compile(r"<[^>]+>")
HASH_RE = re.compile(r"-([0-9a-f]{12})\.(pdf|xlsx|mp4|csv|zip)$", re.I)


def _clean(fragment: str) -> str:
    text = html.unescape(TAG_RE.sub(" ", fragment))
    return re.sub(r"\s+", " ", text).strip()


def fetch_index(dest: Path | None = None) -> dict:
    INDEX_DIR.mkdir(parents=True, exist_ok=True)
    fetched_at = datetime.now(timezone.utc).isoformat()
    response = browser_get(USAID_HOME, timeout=90)
    if response.status_code != 200:
        raise RuntimeError(f"USAID homepage returned {response.status_code}")
    body = response.text
    if "Just a moment" in body and "file-publication" not in body:
        raise RuntimeError("USAID homepage returned a Cloudflare challenge instead of the file index")
    raw_path = dest or (INDEX_DIR / "usaid-home.html")
    raw_path.write_text(body, encoding="utf-8")
    parsed = parse_index(body)
    parsed["fetched_at"] = fetched_at
    parsed["index_url"] = USAID_HOME
    parsed["index_sha256"] = hashlib.sha256(body.encode("utf-8")).hexdigest()
    parsed["http_status"] = response.status_code
    (INDEX_DIR / "index.json").write_text(json.dumps(parsed, indent=2), encoding="utf-8")
    return parsed


def parse_index(body: str) -> dict:
    notice = ""
    notice_match = NOTICE_RE.search(body)
    if notice_match:
        notice = _clean(notice_match.group(1))
    zip_match = ZIP_RE.search(body)
    zip_url = f"{USAID_ORIGIN}/{zip_match.group(1)}" if zip_match else None
    records = []
    parts = RECORD_SPLIT.split(body)[1:]
    for ordinal, part in enumerate(parts, start=1):
        href_match = HREF_RE.search(part)
        title_match = TITLE_RE.search(part)
        if not href_match or not title_match:
            continue
        href = href_match.group(1)
        filename = href.split("?", 1)[0].rsplit("/", 1)[-1]
        suffix = filename.rsplit(".", 1)[-1].lower()
        hash_match = HASH_RE.search(filename)
        detail_match = DETAIL_RE.search(part)
        category_match = CATEGORY_RE.search(part)
        id_match = RECORD_ID_RE.search(part)
        records.append(
            {
                "release_ordinal": ordinal,
                "publisher_record_id": id_match.group(1) if id_match else None,
                "title": _clean(title_match.group(1)),
                "publisher_category": _clean(category_match.group(1)) if category_match else None,
                "publisher_detail": _clean(detail_match.group(1)) if detail_match else None,
                "filename": filename,
                "media_type": suffix,
                "source_url": f"{USAID_ORIGIN}/{href.lstrip('/')}",
                "sha256_prefix": hash_match.group(1).lower() if hash_match else None,
            }
        )
    counts: dict[str, int] = {}
    for record in records:
        counts[record["media_type"]] = counts.get(record["media_type"], 0) + 1
    return {
        "publisher_notice": notice,
        "zip_url": zip_url,
        "record_count": len(records),
        "media_counts": counts,
        "records": records,
    }


def load_saved_index() -> dict:
    return json.loads((INDEX_DIR / "index.json").read_text(encoding="utf-8"))
