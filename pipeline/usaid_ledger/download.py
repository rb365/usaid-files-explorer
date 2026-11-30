"""Download each file linked from the USAID Files index and check the hash prefix in its name."""

from __future__ import annotations

import hashlib
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from usaid_ledger.config import FILES
from usaid_ledger.http_util import browser_stream

MAGIC = {
    "pdf": b"%PDF",
    "xlsx": b"PK",
    "mp4": b"\x00\x00\x00",
}


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def _looks_valid(path: Path, media_type: str) -> bool:
    with path.open("rb") as handle:
        head = handle.read(16)
    if head.lstrip().startswith(b"<!") or head.lstrip().startswith(b"<html") or b"Just a moment" in head:
        return False
    if media_type == "pdf":
        return head.startswith(b"%PDF")
    if media_type == "xlsx":
        return head.startswith(b"PK")
    if media_type == "mp4":
        return b"ftyp" in head
    return len(head) > 0


def download_one(record: dict) -> dict:
    FILES.mkdir(parents=True, exist_ok=True)
    dest = FILES / record["filename"]
    result = {
        "filename": record["filename"],
        "source_url": record["source_url"],
        "local_path": str(dest),
        "status": "downloaded",
        "bytes": None,
        "sha256": None,
        "prefix_ok": None,
        "error": None,
    }
    try:
        if dest.exists() and dest.stat().st_size > 0 and _looks_valid(dest, record["media_type"]):
            digest = _sha256(dest)
            prefix = record.get("sha256_prefix")
            if prefix and digest.startswith(prefix):
                result.update(status="cached", bytes=dest.stat().st_size, sha256=digest, prefix_ok=True)
                return result
        size = browser_stream(record["source_url"], dest)
        if not _looks_valid(dest, record["media_type"]):
            dest.unlink(missing_ok=True)
            result.update(status="invalid", error="response was not the expected file type", bytes=size)
            return result
        digest = _sha256(dest)
        prefix = record.get("sha256_prefix")
        prefix_ok = True if not prefix else digest.startswith(prefix)
        result.update(bytes=size, sha256=digest, prefix_ok=prefix_ok, status="downloaded" if prefix_ok else "hash_mismatch")
        return result
    except Exception as exc:
        result.update(status="error", error=str(exc))
        return result


def download_all(records: list[dict], skip_video: bool = False, workers: int = 4) -> list[dict]:
    selected = [r for r in records if not (skip_video and r["media_type"] == "mp4")]
    results: list[dict] = []
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = {pool.submit(download_one, record): record for record in selected}
        done = 0
        for future in as_completed(futures):
            done += 1
            item = future.result()
            results.append(item)
            print(f"[download] {done}/{len(selected)} {item['status']} {item['filename']}", flush=True)
    if skip_video:
        for record in records:
            if record["media_type"] == "mp4":
                results.append(
                    {
                        "filename": record["filename"],
                        "source_url": record["source_url"],
                        "local_path": None,
                        "status": "skipped_video",
                        "bytes": None,
                        "sha256": None,
                        "prefix_ok": None,
                        "error": "video download skipped by flag; the file remains listed from the index",
                    }
                )
    return results
