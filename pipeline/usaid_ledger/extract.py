"""Extract PDF text, with OCR only when a page has almost no text layer, and load spreadsheets as cells."""

from __future__ import annotations

import shutil
import subprocess
import tempfile
from datetime import date, datetime
from pathlib import Path

import pymupdf

ALNUM_MIN = 40


def _alnum_count(text: str) -> int:
    return sum(character.isalnum() for character in text)


def _ocr_png(png: bytes) -> tuple[str, str | None]:
    if not shutil.which("tesseract"):
        return "", "tesseract_not_installed"
    with tempfile.NamedTemporaryFile(suffix=".png") as handle:
        handle.write(png)
        handle.flush()
        proc = subprocess.run(
            ["tesseract", handle.name, "stdout", "-l", "eng", "--psm", "6"],
            capture_output=True,
            timeout=90,
            check=False,
        )
    if proc.returncode != 0:
        err = proc.stderr.decode("utf-8", "replace")[:300]
        return "", f"tesseract_exit_{proc.returncode}: {err}"
    return proc.stdout.decode("utf-8", "replace"), None


def extract_pdf(path: Path, skip_ocr: bool = False) -> list[dict]:
    document = pymupdf.open(path)
    pages = []
    try:
        for index, page in enumerate(document, start=1):
            text = page.get_text("text") or ""
            method = "text"
            error = None
            if _alnum_count(text) < ALNUM_MIN and not skip_ocr:
                images = page.get_images() or []
                # Vector lines are common on memos that already have a text layer.
                # OCR only when the page is empty or actually contains an image.
                if images or _alnum_count(text) == 0:
                    print(f"[ocr] {path.name} page {index}", flush=True)
                    try:
                        pixmap = page.get_pixmap(dpi=120, alpha=False)
                        ocr_text, error = _ocr_png(pixmap.tobytes("png"))
                        if _alnum_count(ocr_text) > _alnum_count(text):
                            text = ocr_text
                            method = "ocr"
                        elif error:
                            method = "text_ocr_failed"
                    except Exception as exc:
                        error = str(exc)[:300]
                        method = "text_ocr_failed"
            pages.append(
                {
                    "page_number": index,
                    "sheet_name": None,
                    "text": text,
                    "char_count": len(text),
                    "extract_method": method,
                    "extract_error": error,
                }
            )
    finally:
        document.close()
    return pages


def _cell_text(value) -> str | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.isoformat(sep=" ")
    if isinstance(value, date):
        return value.isoformat()
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value)


def extract_xlsx(path: Path) -> tuple[list[dict], list[dict]]:
    import openpyxl

    workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
    pages = []
    cells = []
    try:
        for sheet in workbook.worksheets:
            lines = []
            for row in sheet.iter_rows():
                for cell in row:
                    rendered = _cell_text(cell.value)
                    if rendered is None or rendered == "":
                        continue
                    cells.append(
                        {
                            "sheet_name": sheet.title,
                            "row_number": cell.row,
                            "column_number": cell.column,
                            "column_letter": cell.column_letter,
                            "value_text": rendered,
                        }
                    )
                    lines.append(f"{cell.coordinate}: {rendered}")
            text = "\n".join(lines)
            pages.append(
                {
                    "page_number": None,
                    "sheet_name": sheet.title,
                    "text": text,
                    "char_count": len(text),
                    "extract_method": "spreadsheet",
                    "extract_error": None,
                }
            )
    finally:
        workbook.close()
    return pages, cells
