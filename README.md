# USAID Files ledger

A local reading aid for the November 24, 2026 [USAID Files](https://www.usaid.gov/) release and the USAspending award records of organizations named in those files.

The files are memos, emails, briefings, spreadsheets, and webinar videos. They are not a spending ledger. Obligation and outlay figures in the app are copied from USAspending fields. Dollar amounts printed in a document stay attached to the page they were read from, and they are not added to award totals. Entity matches are labeled `matched` with a confidence score. Redaction markers are kept as written.

## Why a server, not DuckDB-WASM

Ingest cannot run in the browser. It downloads the release, extracts PDF text, OCRs pages that have no text layer, pages through the USAspending API, and resolves recipient names. Those steps need a filesystem, a long-running process, and Tesseract.

The query path uses the same engine and the same file. The number on the screen is the number in `data/ledger.duckdb`, not a second copy loaded into a different build. The SQL console is that file opened read-only, with `enable_external_access` off, so a statement cannot read arbitrary files.

DuckDB 2.0.1 is the library in this app:

- Python package `duckdb==2.0.1` for ingest
- `@duckdb/node-api@2.0.1-r.1` (bindings `2.0.1-r.1`) for the Next.js server

DuckDB-WASM’s repository describes a build based on DuckDB 2.0.1, and the project docs list 2.0.1 for the Wasm client. The npm `latest` tag of `@duckdb/duckdb-wasm` is still on the 1.33 line. The `next` tag is a development build. This app does not use that package.

## Run it

Requirements: Node.js 22, Python 3.12, and Tesseract (`tesseract-ocr` with the English language data) for the OCR fallback.

```bash
python3 -m pip install -r pipeline/requirements.txt
npm install
npm run ingest
npm run dev
```

The dev server listens on [http://127.0.0.1:4179](http://127.0.0.1:4179).

`npm run ingest` is `PYTHONPATH=pipeline python3 -m usaid_ledger`. It is safe to run again. Files whose SHA-256 still matches the prefix in the filename are not downloaded twice. The database is rebuilt from the files on disk. USAspending responses are cached under `data/cache` and reused unless you pass `--refresh-awards`.

Useful flags:

```bash
PYTHONPATH=pipeline python3 -m usaid_ledger --skip-video
PYTHONPATH=pipeline python3 -m usaid_ledger --skip-ocr
PYTHONPATH=pipeline python3 -m usaid_ledger --refresh-awards
```

`--skip-video` leaves the three webinar videos in the catalog and does not download them. Nothing in the app transcribes video.

Downloaded files, the DuckDB database, and the Parquet copies under `data/parquet` are gitignored. They are produced by ingest.

## What the pipeline stores

1. The index at `https://www.usaid.gov/`, saved under `data/index`. Each record links to `https://www.usaid.gov/files/{name}-{12 hex}.{ext}`. The 12 hex characters are the start of the SHA-256 of the file. A mismatch is stored and the file is not extracted.
2. PDF text from the text layer. A page is OCR’d only when that layer has fewer than 40 letters or digits and the page is empty or contains an image. Spreadsheets are loaded as cells.
3. Mentions of organizations, people, programs, countries, and redaction markers, plus dollar amounts, dates, and award-id-shaped strings. Each fact keeps the document and the page, sheet, or row.
4. USAspending prime awards for which USAID is the awarding agency, the funding agency, or both, in the API’s search window of 2007-10-01 through 2026-09-30. Subaward lines come from `POST /api/v2/subawards/`. A second search records subawards where a matched name is the sub-awardee. `spending_over_time` is stored separately and is not forced to equal the sum of Award Amount.
5. A match between a name in the files and a USAspending recipient. Totals include a match only at confidence 0.85 or higher:
   - 1.00 — an award id or UEI from the award table appears on a page
   - 0.95 — the normalized legal name is the same
   - 0.90 — an organization found by a legal-suffix pattern, and only when the normalized names are equal
   - 0.85 — a curated alias, such as an acronym or Facebook beside Meta Platforms

   Different UEIs are not merged. Google’s pattern does not include Google Ireland, and YouTube is not rolled into Google. Fuzzy matches are not loaded into the award tables.

Parquet files are written beside the database. The app reads the DuckDB file.

## How to read a figure

| Figure | Source |
| --- | --- |
| Award Amount | USAspending `spending_by_award` field `Award Amount`. On the awards checked during ingest, this is compared with award-detail `total_obligation`. |
| Total Outlays | USAspending field `Total Outlays`, compared with award-detail `total_outlay` on the same check. |
| Bars by fiscal year | USAspending `spending_over_time`, field `aggregated_amount`, for USAID as the awarding agency. The fiscal year is the API’s, not the fiscal year of Base Obligation Date. |
| Flow diagram, left side | Sum of Award Amount. An office appears only when Awarding Office is populated. |
| Flow diagram, right side | Sum of subaward `amount`, excluding VOID ids and amounts of zero. A remainder is Award Amount minus that sum, and only when every subaward page for that recipient finished and no VOID line had a positive amount. |
| Dollar amount in a document | The characters on that page. Approximate wording (“about”, “roughly”, and similar) is not given a number. |

A program filter keeps awards to recipients that are named in a file which also names that program. It is a co-mention, not a CFDA code. CFDA 98.001 on a USAID award is the generic foreign-assistance code.

## Known gaps

- Many files contain no dollar amount. Correspondence does not become an obligation.
- The search window starts at 2007-10-01 because that is what the USAspending award search covers. Older assistance is outside this database.
- Awarding Sub Agency is usually the same as the agency, and Awarding Office is usually empty. The diagram does not invent a bureau.
- Subaward lines are requested for every prime award when a recipient has 120 or fewer USAID awards in this pull, otherwise for the 40 largest awards by Award Amount and any award whose id appears in a file. The diagram says when a remainder was withheld because of that.
- VOID subaward ids and zero amounts are stored in the table and omitted from the diagram.
- Videos are not transcribed.
- ForeignAssistance.gov did not return a recipient-level extract when this pipeline was written. The probe result is stored in `source_notes`. Recipient totals are not taken from that site.
- A file that mentions a recipient is not evidence that an award funded the activity described in the file.
- Redactions are not reconstructed, including by OCR of a black box. In this release the extractor found no literal redaction markers (`[REDACTED]`, `(b)(6)`, or a run of block characters) in the text layer. A black box that is only an image stays a black box.
- `$1.5 million`, `$1.5M`, and `$1.5 trillion` are stored at that magnitude. Wording such as “about” or “approximately” is stored without a number. A range such as “$8 to 10M” is stored without picking one end. “Up to” and “more than” keep the printed number and the qualifier.
- Different UEIs are separate rows. A similar legal name with a second UEI is not folded into the first, so both can appear in a total.
- Award Amount sums are sums of the API’s numbers as stored in DOUBLE, then shown in dollars and cents. They are not a separate estimate.
- The first award-detail check used a browser-like client and received the HTML API browser, so those eight rows were fetched again with `Accept: application/json`.

## This release

Figures below are from the database built for the index fetched from https://www.usaid.gov/ in this run. DuckDB reports `v2.0.1`.

| Item | Rows |
| --- | --- |
| Documents | 248 (242 PDF, 3 XLSX, 3 MP4) |
| Pages / spreadsheet cells | 2,173 / 741 |
| Pages read by OCR | 496 |
| Entities / mentions | 503 / 16,673 |
| Document dollar strings / with a parsed number | 223 / 204 |
| Entity matches / included in money totals | 101 / 61 |
| Prime awards / subaward lines | 2,085 / 11,152 |
| Award ids or UEIs found on a page | 154 |

The money totals on the overview are the 2,081 prime awards whose recipient match has confidence of at least 0.85. That is a name match to a file, not a finding that the award funded the activity in the file. Global Disinformation Index, YouTube, IREX, and Alphabet had no USAspending recipient under the name rules used here, so they are not in those totals.

On the eight largest awards, Award Amount matched award-detail `total_obligation` eight times. Total Outlays matched `total_outlay` seven times. One contract, `CONT_AWD_AID623C000900014_7200_-NONE-_-NONE-`, has Total Outlays `0` in the search result and no `total_outlay` on the detail record.

Subaward lines were requested for 608 of the 2,085 prime awards, and those 608 requests finished. A recipient with 120 or fewer awards in this pull had every prime expanded. A larger recipient was limited to the 40 largest awards plus any award id printed in a file. The diagram does not draw a remainder for a recipient when some of that recipient’s awards were not expanded. In this database that applies to 4 recipients.

## Pages

- `/` — Award Amount, outlays, the fiscal-year series, the flow diagram, and the largest matched recipients
- `/awards` and `/recipients` — filters and CSV
- `/recipients/[id]` — awards, subawards, and the file quotes
- `/documents` — full-text search and the extracted text
- `/network` — organizations and people that occur in the same file
- `/sql` — one read-only statement
- `/about` — the publisher’s notice, the spot check, and the ingest notes

CSV for a filtered view is the `CSV` link on that view. SQL results have their own CSV button, capped at 500 rows.
