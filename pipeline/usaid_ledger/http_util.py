"""HTTP helpers. usaid.gov sits behind Cloudflare; a browser-grade TLS client is required."""

from __future__ import annotations

import json
import time
import urllib.error
import urllib.request

from curl_cffi import requests as creq

UA = "usaid-files-ledger/1.0 (public-records research)"


def browser_get(url: str, timeout: int = 120) -> creq.Response:
    last: Exception | None = None
    for attempt in range(4):
        try:
            response = creq.get(url, impersonate="chrome", timeout=timeout, allow_redirects=True)
            if response.status_code in {429, 500, 502, 503, 504}:
                time.sleep(1.5 * (attempt + 1))
                continue
            return response
        except Exception as exc:  # network errors from curl_cffi
            last = exc
            time.sleep(1.5 * (attempt + 1))
    if last:
        raise last
    raise RuntimeError(f"GET failed for {url}")


def browser_stream(url: str, dest, timeout: int = 600) -> int:
    last: Exception | None = None
    for attempt in range(4):
        try:
            with creq.Session(impersonate="chrome") as session:
                response = session.get(url, timeout=timeout, allow_redirects=True, stream=True)
                if response.status_code != 200:
                    response.close()
                    time.sleep(1.5 * (attempt + 1))
                    continue
                total = 0
                with open(dest, "wb") as handle:
                    for chunk in response.iter_content(chunk_size=1024 * 256):
                        if chunk:
                            handle.write(chunk)
                            total += len(chunk)
                return total
        except Exception as exc:
            last = exc
            time.sleep(1.5 * (attempt + 1))
    if last:
        raise last
    raise RuntimeError(f"download failed for {url}")


def api_post(url: str, payload: dict, timeout: int = 120) -> tuple[int, dict | str]:
    data = json.dumps(payload).encode()
    last: Exception | None = None
    for attempt in range(5):
        req = urllib.request.Request(
            url,
            data=data,
            headers={"Content-Type": "application/json", "User-Agent": UA},
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as response:
                return response.status, json.load(response)
        except urllib.error.HTTPError as exc:
            body = exc.read().decode("utf-8", "replace")
            if exc.code in {429, 500, 502, 503, 504} and attempt < 4:
                time.sleep(1.6 * (attempt + 1))
                continue
            return exc.code, body[:4000]
        except Exception as exc:
            last = exc
            time.sleep(1.6 * (attempt + 1))
    return 0, str(last)
