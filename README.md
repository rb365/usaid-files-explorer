# USAID Files ledger

A reading aid for the November 24, 2026 [USAID Files](https://www.usaid.gov/) release and the USAspending award records of organizations named in those files.

The public site is [https://rb365.github.io/usaid-files-explorer/](https://rb365.github.io/usaid-files-explorer/). It loads compressed Parquet tables in the browser with **DuckDB-WASM 1.33.1-dev57.0**. npm `latest` for `@duckdb/duckdb-wasm` is still on the 1.33 line; there is no published 2.x WASM build. The tables themselves were written by DuckDB **2.0.1**. The source PDFs are not on Pages. Each document links to its `usaid.gov` URL.

## Public site: sources, method, and refresh

### Sources

- The file index and files are the November 24, 2026 USAID Files release at [https://www.usaid.gov/](https://www.usaid.gov/). This run stored 248 records (242 PDFs, 3 spreadsheets, 3 videos). The publisher also links a ZIP of the full set. The pipeline downloads each linked file and checks the SHA-256 prefix in the filename. The public site does not redistribute those files.
- Prime awards, outlays, fiscal-year aggregates, and subawards come from the USAspending API for the agency name “Agency for International Development”, from 2007-10-01 through 2026-09-30. That start date is the earliest date the award search accepts. An award is included once whether USAID is the awarding agency, the funding agency, or both.
- ForeignAssistance.gov did not return a recipient-level extract. Nothing from that site is in the totals.

The files are memos, emails, briefings, spreadsheets, and videos. They are not a spending ledger. A file that names an organization is not a statement that an award funded the activity described in the file.

### Match confidence

A recipient is included in the money totals only when a name in the files matches a USAspending recipient at confidence **0.85 or higher**. The badge on each row is that match, not a claim about the purpose of the award.

| Confidence | Rule |
| --- | --- |
| 1.00 | An award id or UEI from the award table appears on a page |
| 0.95 | The normalized legal name is the same |
| 0.90 | An organization found by a legal-suffix pattern, and only when the normalized names are equal |
| 0.85 | A curated alias, such as an acronym, or Facebook beside Meta Platforms |

Different UEIs are not merged. Google’s pattern does not include Google Ireland, and YouTube is not rolled into Google. Fuzzy matches are not loaded. Award Amount on the overview is the sum of the USAspending `Award Amount` field. `spending_over_time` is stored separately and is not forced to equal that sum. Dollars printed in a document stay on the page where they were read.

### Limitations

- Many files contain no dollar amount. Correspondence does not become an obligation.
- Global Disinformation Index, YouTube, and Alphabet had no USAspending recipient under these name rules, so they are not in the money totals. IREX is included under the legal name International Research and Exchanges Board Inc. The acronym search `IREX` still does not match that name by itself.
- Awarding Office is blank in the USAspending search result. The value stored here is `office_agency_name` from the award detail record, and the site can filter on it.
- Subaward lines are requested for every loaded prime award. A counted total keeps one amount per subaward: a later positive report replaces the running total when it is at least 80 percent of it, a smaller positive amount is added, a negative amount is added, a zero does not erase the subaward, and an exact duplicate is kept once. The filed sum is the sum of every stored line and is the figure that matches USAspending `total_subaward_amount`. VOID ids stay in the table and are left out of the counted sum.
- The three videos are catalogued and not transcribed. The text layer of this release contained no literal redaction marker. Black boxes were not reconstructed, including by OCR.
- On the eight largest awards, Award Amount matched award-detail `total_obligation` eight times. Total Outlays matched `total_outlay` seven times. One contract has Total Outlays `0` in the search result and no `total_outlay` on the detail record.
- The published Parquet is one ZSTD file per table, about 3.5 MB in total. Each file is far under the 100 MB Pages limit. The built site is about 80 MB because it includes the DuckDB-WASM binaries.

### Refresh when a new batch is published

From a machine that can run the Python pipeline and has the local database:

```bash
PYTHONPATH=pipeline python3 -m usaid_ledger
PYTHONPATH=pipeline python3 -m usaid_ledger.export_pages
```

The first command rebuilds `data/ledger.duckdb` from the current index. Files whose SHA-256 still matches the prefix in the filename are not downloaded again. USAspending responses are cached unless you pass `--refresh-awards`. The second command rewrites `site/public/data/*.parquet` and `manifest.json`, omitting local file paths and the request log. Commit those Parquet files and push `main`. The Pages workflow builds `site/` and deploys the result. It does not re-download the USAID files.

The files are memos, emails, briefings, spreadsheets, and webinar videos. They are not a spending ledger. Obligation and outlay figures in the app are copied from USAspending fields. Dollar amounts printed in a document stay attached to the page they were read from, and they are not added to award totals. Entity matches are labeled `matched` with a confidence score. Redaction markers are kept as written.

## Local server and the public site

Ingest cannot run in the browser. It downloads the release, extracts PDF text, OCRs pages that have no text layer, pages through the USAspending API, and resolves recipient names. Those steps need a filesystem, a long-running process, and Tesseract.

The local Next.js app queries `data/ledger.duckdb` with `@duckdb/node-api@2.0.1-r.1`, opened read-only and with `enable_external_access` off. Python ingest uses `duckdb==2.0.1`.

GitHub Pages cannot run that server. The public site is the Vite app in `site/`. It queries the committed Parquet with DuckDB-WASM 1.33.1-dev57.0. That is the npm `latest` tag. No 2.x WASM package is published. The SQL console on Pages is still one read-only statement, and file-reading functions are refused.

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
| Flow diagram, left side | Sum of Award Amount. The diagram draws the 12 largest awarding offices among the largest recipients. The home page table and the award filter list every office. |
| Flow diagram, right side | Counted subaward `amount` under the cumulative-or-incremental rule, excluding VOID ids, zeros, older restatements, and exact duplicates. Dollar labels are drawn on the larger links. A remainder is Award Amount minus that sum, and only when every subaward page for that recipient finished and no VOID line had a positive amount. |
| Dollar amount in a document | The characters on that page. Approximate wording (“about”, “roughly”, and similar) is not given a number. |

A program filter keeps awards to recipients that are named in a file which also names that program. It is a co-mention, not a CFDA code. CFDA 98.001 on a USAID award is the generic foreign-assistance code.

## Known gaps

- Many files contain no dollar amount. Correspondence does not become an obligation.
- The search window starts at 2007-10-01 because that is what the USAspending award search covers. Older assistance is outside this database.
- Awarding Sub Agency is usually the same as the agency. Awarding Office comes from the award detail, not from the blank search field.
- Subaward lines are requested for every loaded prime award. The diagram says when a remainder was withheld because a pull did not finish or a VOID line had a positive amount.
- VOID subaward ids and zero amounts are stored in the table and omitted from the diagram. Older restatements and exact duplicate rows are stored too, and they are marked so a total can show the filed sum and the counted sum. A zero report does not drop a subaward that has a positive report.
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
| Entity matches / included in money totals | 116 / 78 |
| Prime awards / subaward lines | 2,492 / 17,411 |
| Award ids or UEIs found on a page | 155 |

The money totals on the overview are the 2,492 prime awards whose recipient match has confidence of at least 0.85. That is a name match to a file, not a finding that the award funded the activity in the file. IREX is included as International Research and Exchanges Board Inc. Consortium for Elections & Political Process Strengthening is included under that legal name. Family Health International (FHI), UEI HHNXTKC5P8N9, is included beside Family Health International, UEI VRAASTY11EA3, and the two are also shown as one organization. Global Disinformation Index, YouTube, and Alphabet had no USAspending recipient under the name rules used here, so they are not in those totals. Department of State awards to IREX are outside the USAID agency filter and are not in the total.

Award Amount matches award-detail `total_obligation` on all 2,492 awards. Total Outlays matches `total_outlay` on every award whose detail record has that field. The comparison is on the data notes page.

Subaward lines were requested for all 2,492 prime awards, and those requests finished. Awarding Office is populated from the award detail on 1,911 of them. The other 581 detail records have no `office_agency_name`. Positive prime-subaward lines sum to $15,804,810,541.99 as filed. The counted total, after the cumulative-or-incremental rule, is $14,158,097,224.11. The sum of every stored prime line, including negatives and zeros, is $15,597,773,425.59, which matches the sum of award-detail `total_subaward_amount`.

## Pages

- `/` — Award Amount, outlays, the fiscal-year series, the flow diagram, and the largest matched recipients
- `/awards` and `/recipients` — filters and CSV
- `/recipients/[id]` — awards, subawards, and the file quotes
- `/documents` — full-text search and the extracted text
- `/network` — organizations and people that occur in the same file
- `/sql` — one read-only statement
- `/notes` — Award Amount, outlays, and subawards, and the reconciliation
- `/about` — the publisher’s notice, the spot check, and the ingest notes

CSV for a filtered view is the `CSV` link on that view. SQL results have their own CSV button, capped at 500 rows.
