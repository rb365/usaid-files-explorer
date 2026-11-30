# Award money patterns worth checking

These are anomalies in the USAID Files ledger's prime-award money, checked against USAspending award detail and transaction history and, for one vehicle, the FPDS-NG public feed. Each item is something to look at in the contract file or the reporting chain. None of them is a finding of wrongdoing. Where a ordinary explanation fits the same numbers, it is stated with the anomaly.

The ledger is not a spending total for democracy, governance, or media programs. It is every USAspending prime award, from 2007-10-01 through 2026-09-30, for recipients matched at confidence 0.85 or higher to a name in the November 24, 2026 USAID Files release. A file that names Chemonics, FHI 360, DAI, or UNICEF pulls in that organization's whole USAID portfolio.

Figures below use the committed Parquet field names (`award_amount` is the search field Award Amount; `total_outlays` is the search field Total Outlays) and the live field names from the sources named in each item. Award pages are `https://www.usaspending.gov/award/{generated_internal_id}`.

## Method

Read on November 30, 2026, with DuckDB 2.0.1, from `site/public/data/awards.parquet` (2,085 awards; Award Amount sums to $39,783,837,047.70) and the other committed tables.

Live pulls the same day:

- `GET /api/v2/awards/{generated_internal_id}/` for all 2,085 awards. Every request returned HTTP 200.
- `POST /api/v2/transactions/` for 996 of those awards: Award Amount at least $10,000,000, every IDV, description keyword matches at least $2,000,000, negative Award Amount, end date before start date, and negative outlays on awards of at least $1,000,000. Page size 5,000. On all 996, the sum of `federal_action_obligation` matched award-detail `total_obligation` within $1, and that `total_obligation` matched Parquet Award Amount within $1.
- FPDS-NG public ATOM feed (`FEEDNAME=PUBLIC`, query `PIID:"…"`) for IDIQ `AIDOAAI1500004` and task orders `AIDOAATO1500007`, `AIDOAATO1500009`, and `AIDOAATO1500010`. Action-level `dollarValues` were summed. The feed's `totalDollarValues` on early modifications is the current total repeated on every modification, so those totals were not used as history.

Where Parquet Total Outlays and award-detail `total_outlay` are both numbers, they matched within $1 on every award. All 388 awards whose Parquet Total Outlays is exactly 0 have award-detail `total_outlay` null. A zero in the ledger's outlay column is an empty detail field, not a reported outlay of zero. Those awards are left out of the outlay comparisons below.

Assistance awards do not carry FPDS competition fields. Extent competed, other-than-full-and-open, offers, and fair-opportunity codes below are from `latest_transaction_contract_data` on contracts and IDVs, which is the latest action, plus FPDS modification 0 where the original offers were read.

## 1. GHSC-PSM: a $3.21 billion ceiling change coded as an address change, and task-order ceilings that more than doubled

The single largest pattern in the ledger is the Global Health Supply Chain – Procurement and Supply Management vehicle and three task orders under it. The dollars are health commodities, not the files' information-integrity subject. The reporting pattern is still the sharpest money anomaly in the extract.

**Vehicle.** [AIDOAAI1500004](https://www.usaspending.gov/award/CONT_IDV_AIDOAAI1500004_7200), Chemonics International, Inc.

| Field | Value |
| --- | --- |
| Award-detail `type_description` | INDEFINITE DELIVERY / INDEFINITE QUANTITY |
| Award-detail `description` | GLOBAL HEALTH SUPPLY CHAIN (GSHC) -PROCUREMENT AND SUPPLY MANAGEMENT (PSM) SINGLE AWARD IDIQ IGF::OT::IGF |
| `date_signed` | 2015-04-15 |
| `period_of_performance.end_date` | 2024-06-12 |
| `total_obligation` / Parquet Award Amount | 0 |
| `base_and_all_options` | 12,712,712,442 |
| `base_exercised_options` | 0 |
| `total_outlay` / Parquet Total Outlays | -4,802.96 |
| `extent_competed` | A, FULL AND OPEN COMPETITION |
| `number_of_offers_received` | 2 |
| `solicitation_procedures` | NP, NEGOTIATED PROPOSAL/QUOTE |

FPDS action amounts on that PIID (these are the modification deltas; they sum to the current ceiling and to net obligations of 0):

- Modification 0, `signedDate` 2015-04-15: `obligatedAmount` 25,000.00, `baseAndAllOptionsValue` 9,500,000,000.00, `lastDateToOrder` 2020-04-14, `extentCompeted` FULL AND OPEN COMPETITION, `numberOfOffersReceived` 2. The description calls it a single-award IDIQ.
- Modification 2, signed 2016-02-26: `lastDateToOrder` moves to 2020-11-23. Obligation and ceiling deltas are 0. `reasonForModification` M, OTHER ADMINISTRATIVE ACTION.
- Modification 11, signed 2020-10-19: `obligatedAmount` -25,000.00 and `baseAndAllOptionsValue` -25,000.00. `reasonForModification` C, FUNDING ONLY ACTION. The description begins "PRE-CLOSE DE-OBLIGATION IN THE AMOUNT OF".
- Modification 13, signed 2024-06-11: `obligatedAmount` 0.00, `baseAndAllOptionsValue` 3,212,737,442.00, `lastDateToOrder` 2024-06-12. `reasonForModification` W, ENTITY ADDRESS CHANGE.

The ordering window recorded on modification 13 is one day. The $3,212,737,442 ceiling delta is coded as an entity address change, and it is signed three and a half years after a modification whose description says pre-close deobligation. That combination is the anomaly worth checking.

A plausible ordinary explanation: FPDS reason codes are often the wrong dropdown for the substance of the modification; the ceiling increase may be a reconciliation so the vehicle ceiling covers task orders already placed; and the one-day `lastDateToOrder` may exist so the ceiling change could be recorded, rather than to open a new year of ordering. The description on modification 0 does say single-award IDIQ, and two offers were recorded, so the vehicle was competed. "Single award" here means one holder after that competition.

**HIV/AIDS task order.** [AIDOAATO1500007](https://www.usaspending.gov/award/CONT_AWD_AIDOAATO1500007_7200_AIDOAAI1500004_7200).

| Field | Value |
| --- | --- |
| Award-detail `type_description` | DELIVERY ORDER |
| `total_obligation` / Award Amount | 6,723,916,684.79 |
| `base_and_all_options` and `base_exercised_options` | 7,560,230,299 |
| `total_outlay` / Total Outlays | 4,736,438,859.80 |
| `period_of_performance` | start 2015-04-20, end 2026-11-28, `last_modified_date` 2025-09-18 |
| Transactions | 127; sum of `federal_action_obligation` 6,723,916,684.79 |

FPDS modification 0, signed 2015-04-17: `obligatedAmount` 2,475,000.00, `baseAndAllOptionsValue` 2,489,618,091.00, `currentCompletionDate` and `ultimateCompletionDate` 2020-04-19, extent competed FULL AND OPEN COMPETITION, `numberOfOffersReceived` 2. The first USAspending transaction is the same date, modification 0, `federal_action_obligation` 2,475,000.00.

Later FPDS ceiling deltas (obligation delta 0 except as noted):

| Mod | Signed | `baseAndAllOptionsValue` | `currentCompletionDate` after the mod | `reasonForModification` |
| --- | --- | --- | --- | --- |
| 29 | 2020-01-15 | 2,685,614,351.00 | 2023-11-28 | M, OTHER ADMINISTRATIVE ACTION |
| 85 | 2022-01-25 | -650,000.00 (obligation delta -650,000.00) | 2023-11-28 | C, FUNDING ONLY ACTION |
| 103 | 2022-11-03 | 583,484,383.00 | 2024-11-28 | M, OTHER ADMINISTRATIVE ACTION |
| 117 | 2024-06-12 | 1,802,163,474.00 | 2026-11-28 | B, SUPPLEMENTAL AGREEMENT FOR WORK WITHIN SCOPE |

Those ceiling deltas plus modification 0 sum to 7,560,230,299.00, the current `base_and_all_options`. The ceiling on this order moved from $2.490 billion to $7.560 billion. Modification 117, the $1.802 billion within-scope supplemental, is signed on the IDIQ's new `lastDateToOrder` (2024-06-12).

No positive FPDS `obligatedAmount` or positive ceiling delta on this order is signed after the completion date then in effect. The extensions happen before the then-current end. The large obligations are incremental funding against that moving ceiling. The largest single later transaction is modification 5, action date 2017-05-18, `action_type_description` FUNDING ONLY ACTION, `federal_action_obligation` 403,801,109.00. Modification 126, action date 2025-08-28, `action_type_description` OTHER ADMINISTRATIVE ACTION, `federal_action_obligation` 326,433,903.86, description "GHSC - CHEMONICS - PSM TO1", is a funding action 15 months before the current end of 2026-11-28.

Outlays of $4.736 billion are 70.4 percent of obligations. Among awards of at least $1 million with a numeric outlay and an end date in 2026, outlays are about 72 percent of obligations. This order, which ended 2026-11-28, sits with that cohort. The unspent-looking gap is about two days of closeout lag as of this pull, plus whatever remains to be billed.

Ordinary explanation for the growth from a $2,475,000 initial obligation: USAID incrementally funds multi-year supply-chain orders as annual appropriations arrive. The part that is not explained by incremental funding is the ceiling itself more than tripling, twice under reason code M (other administrative action), including a $2.686 billion ceiling increase on 2020-01-15.

**Malaria task order.** [AIDOAATO1500009](https://www.usaspending.gov/award/CONT_AWD_AIDOAATO1500009_7200_AIDOAAI1500004_7200). Same parent. Award Amount / `total_obligation` 2,990,215,080.32. `base_and_all_options` 3,295,901,478. `total_outlay` 2,032,337,142.60. Current period of performance end 2027-11-28. FPDS modification 0, signed 2015-04-17: `obligatedAmount` 1,511,491.00, `baseAndAllOptionsValue` 1,427,473,038.00, completion 2020-04-19, full and open, 2 offers.

Ceiling deltas worth checking:

- Modification 26, signed 2019-10-23: `baseAndAllOptionsValue` 1,037,029,463.00, obligation delta 0, reason B, SUPPLEMENTAL AGREEMENT FOR WORK WITHIN SCOPE. Completion date still 2020-11-28.
- Modification 59, signed 2024-09-25: `baseAndAllOptionsValue` 730,754,448.00, obligation delta 0, reason B, SUPPLEMENTAL AGREEMENT FOR WORK WITHIN SCOPE, `currentCompletionDate` 2026-11-28. That date is after the IDIQ `lastDateToOrder` of 2024-06-12.
- Modification 69, signed 2026-09-25: obligation delta 0, ceiling delta 0, `currentCompletionDate` 2027-11-28. `reasonForModification` A, ADDITIONAL WORK (NEW AGREEMENT, JUSTIFICATION REQUIRED). The description begins "THE PURPOSE OF THIS MODIFICATION IS TO DO A BUDGET REALIGNMENT AND EXTEND THE PERIOD OF PERFORMANCE".

The anomaly is the mismatch on modification 69: the reason code says additional work that requires a new-agreement justification, the description says a budget realignment and an extension, and both dollar deltas are zero. It is also a September 25 action. No positive obligation on this order was signed after the completion date then in effect. A plausible ordinary explanation is a mis-selected FPDS reason code on an administrative extension of an existing order. Modifications of an existing order after the IDIQ's last date to order can be permitted even when a new order would not; that is the question to check, not a conclusion.

**PRH task order.** [AIDOAATO1500010](https://www.usaspending.gov/award/CONT_AWD_AIDOAATO1500010_7200_AIDOAAI1500004_7200). Award Amount / `total_obligation` 809,084,463.96. `base_and_all_options` 982,410,511. `total_outlay` 445,268,174.23. FPDS modification 0, signed 2015-04-16: `obligatedAmount` 800,000.00, `baseAndAllOptionsValue` 1,113,239,313.00, completion 2020-04-19, full and open, 2 offers. Modification 16, signed 2019-11-19, cut the ceiling by 440,919,400.00 (reason B, supplemental within scope). Modification 49, signed 2024-08-27, raised it by 228,616,397.00 and set completion to 2026-11-28, again after the IDIQ last date to order. Modification 54, signed 2025-03-17, reason F, TERMINATE FOR CONVENIENCE (COMPLETE OR PARTIAL), sets `currentCompletionDate` to 2025-03-17. Modification 55, the same day, `obligatedAmount` -7,003,696.71, reason C, FUNDING ONLY ACTION, description "DE-OBLIGATING DUE TO CANCELLING FUNDS."

After that termination, obligations are still $809.1 million and outlays are $445.3 million. The recorded deobligation is $7.0 million. The gap of $363,816,289.73 is an anomaly worth checking: a terminated order with a small cancelling-funds entry and a much larger obligation-minus-outlay balance. Ordinary explanations include outlay lag on a commodity pipeline, closeout still open (`last_modified_date` on the award detail is 2026-09-21), and costs incurred before termination that were not yet recorded as outlays.

## 2. A February 2025 wave of convenience terminations, and one option exercise reversed three weeks later

Inside the 996-award transaction pull, 122 actions in 2025 have `action_type_description` "TERMINATE FOR CONVENIENCE (COMPLETE OR PARTIAL)", on 119 awards. Seventy-seven of those actions are dated 2025-02-26 and sixteen are dated 2025-02-12. On most of those rows `federal_action_obligation` is 0. The termination action and any deobligation are often different modifications.

The dollar outlier on a termination row itself is [7200AA22C00044](https://www.usaspending.gov/award/CONT_AWD_7200AA22C00044_7200_-NONE-_-NONE-), Chemonics, description beginning "GREEN RECOVERY INVESTMENT PLATFORM".

| Field | Value |
| --- | --- |
| `type_description` | DEFINITIVE CONTRACT |
| `date_signed` | 2022-09-21 |
| `extent_competed` | A, FULL AND OPEN COMPETITION |
| `number_of_offers_received` | 13 |
| `type_of_contract_pricing_description` | COST PLUS FIXED FEE |
| `total_obligation` / Award Amount | 67,372,443.03 |
| `base_and_all_options` and `base_exercised_options` | 249,098,367.46 |
| `total_outlay` | 50,058,135.40 |
| `period_of_performance.end_date` | 2025-02-11 |
| `period_of_performance.last_modified_date` | 2025-05-23 |

Transactions: modification 0 on 2022-09-21, `federal_action_obligation` 9,425,000.00. Modification P00012 on 2025-01-17, `action_type_description` EXERCISE AN OPTION, `federal_action_obligation` 36,495,949.00, description beginning "THE PURPOSE OF THIS MODIFICATION IS TO CHANGE THE ACTIVITY TITLE, EXERCISE OPTION PERIOD, AND PROVID". Modification P00013 on 2025-02-11, `action_type_description` TERMINATE FOR CONVENIENCE (COMPLETE OR PARTIAL), `federal_action_obligation` -103,776,404.52, and the description text still begins with the same option-exercise sentence.

The anomaly worth checking is an option exercised for $36.5 million on January 17, 2025, then a convenience termination on February 11, 2025, that deobligates $103.8 million, while `base_and_all_options` remains $249.1 million and outlays are $50.1 million. A plausible ordinary explanation is a program cancellation after the option had already been exercised, with the description text carried forward onto the termination action, and the ceiling left at the pre-termination value because FPDS ceiling fields are not always reduced when funds are cancelled. The base award date of 2022-09-21 is also inside the fiscal-year-end window in item 6.

A smaller illustration of a termination row that moves $0 while a large balance remains: [72029424F00004](https://www.usaspending.gov/award/CONT_AWD_72029424F00004_7200_7200AA21D00016_7200), DAI Global LLC. Award Amount 17,000,000. `total_outlay` 768,426.93. `base_and_all_options` 48,445,638. `date_signed` 2024-09-28. `period_of_performance.end_date` 2025-02-12. The terminate-for-convenience action is modification P00002 on 2025-02-12 with `federal_action_obligation` 0. Obligation minus outlay is about $16.2 million, on a ceiling of $48.4 million. Worth checking whether the unoutlayed obligation was cancelled on a later action that is not in this extract, or is still open. Ordinary explanation: termination for convenience does not, by itself, deobligate; a separate funds action has to do that, and it may be late.

Across terminated-in-2025 awards in the transaction pull whose outlay is numeric, 44 still show obligation minus outlay above $5 million. Those gaps sum to about $1.10 billion. The PRH task order in item 1 is $363.8 million of that. This is a closeout queue worth checking, not evidence that the balances were kept for another purpose. Many termination rows with a $0 obligation change are consistent with the deobligation being posted separately, or not yet posted.

## 3. Closed awards whose outlay figure is populated and far below obligations

For awards of at least $1 million with a numeric Total Outlays and an end date, the outlay ratio is about 0 percent for cohorts ending 2008 through 2018, about 29 percent for 2020, and about 62 to 74 percent for 2023 through 2026. The early zeros are the empty-outlay pattern described above, once nulls are removed from the "zero" pile: the pre-2019 "zero outlay" awards are mostly missing outlay feeds. They are not treated here as unspent money.

The awards below have a real `total_outlay`, an end date before 2026, Award Amount of at least $20 million, and outlays under 25 percent of obligations. Forty-eight such awards have a combined obligation-minus-outlay of about $2.86 billion. The largest:

**[AID620A1100002](https://www.usaspending.gov/award/ASST_NON_AID620A1100002_072)**, Family Health International. Description "STRENGTHENING INTEGRATED DELIVERY OF HIV/AIDS SERVICES (SIDHAS)". `total_obligation` 439,352,465. `total_outlay` 32,831,699.27 (7.5 percent). `date_signed` 2011-09-08. Period of performance end 2021-09-10, `last_modified_date` 2022-03-21. Thirty-eight transactions; the first positive `federal_action_obligation` is 8,442,953.00 and later positive transactions sum to about $433 million. The subaward table for this prime has 993 rows and a raw sum of amounts far above the prime (about $1.29 billion). Those rows repeat subaward numbers with rising amounts on the same parties (for example subaward `640.0086`, Howard University, 11 rows, max amount 27,482,020, sum of rows 217,925,276). That shape is cumulative re-reporting. It is a reason not to read the raw subaward sum as money on top of the prime, and it does not explain the prime's outlay figure.

**[AIDOAAA1400045](https://www.usaspending.gov/award/ASST_NON_AIDOAAA1400045_072)**, Family Health International. Description "APP 936-8102 - AIDSFREE". `total_obligation` 311,079,411.33. `total_outlay` 51,405,299.64 (16.5 percent). `date_signed` 2014-06-05. End 2021-12-30, `last_modified_date` 2023-07-10. Seventy-five transactions, from a first positive obligation of 2,850,000.00.

**[AIDEPPI040400020](https://www.usaspending.gov/award/CONT_AWD_AIDEPPI040400020_7200_AIDEPPI000400020_7200)**, Chemonics. Description begins "THE PURPOSE OF THIS TASK ORDER IS TO IMPLEMENT BROAD SCALE INVESTMENTS IN SUSTAINABLE NATURAL RESOURCE MANAGEMENT". `total_obligation` 145,428,513.80. `total_outlay` 90,666.49 (0.06 percent). `base_and_all_options` 425,069,922.80. `date_signed` 2009-05-28. End 2022-06-27. `extent_competed` NDO, NON-COMPETITIVE DELIVERY ORDER. `number_of_offers_received` 3. `fair_opportunity_limited` MG, MINIMUM GUARANTEE. `type_of_contract_pricing_description` FIXED PRICE AWARD FEE. The first transaction, 2009-05-28, modification 0, `federal_action_obligation` 300,000.00. A noncompetitive delivery order under the minimum-guarantee exception can be a normal IDIQ feature. The anomaly worth checking is a populated outlay of $90,666.49 against $145.4 million obligated and a $425.1 million ceiling, on an order that ended in 2022. Ordinary explanation: outlay reporting for this older fixed-price order never filled in, and the $90,666.49 is a fragment rather than the cost incurred.

**[AID668A1300005](https://www.usaspending.gov/award/ASST_NON_AID668A1300005_072)**, Internews Network. Description on the base action "I-STREAM - NEW AWARD"; later transactions say "STRENGTHENING FREE AND INDEPENDENT MEDIA IN SOUTH SUDAN (I-STREAM) PROGRAM". This is one of the media awards actually in the files' subject area. `total_obligation` 81,268,479. `total_outlay` 15,591,294 (19.2 percent). `date_signed` 2013-09-25. End 2022-09-30, `last_modified_date` 2024-02-05. First transaction 2013-09-25, modification 0000, `action_type_description` New Award, `federal_action_obligation` 11,683,847.00. The last financial transaction is modification 0020 on 2024-01-30, `action_type_description` Other Action, Financial, `federal_action_obligation` -123,218.00. The recorded post-close deobligation is $123,218 against an obligation-minus-outlay gap of about $65.7 million. Worth checking as a closeout. Ordinary explanations: assistance outlays under-reported relative to obligations, and a cooperative agreement's outlay feed that captured only part of what was drawn.

Two more recent contract examples where the outlay is a small negative rather than a small positive, so the figure is populated:

- [AID306TO1300009](https://www.usaspending.gov/award/CONT_AWD_AID306TO1300009_7200_AIDOAAI1200035_7200), Chemonics. Award Amount 77,057,135.82. `total_outlay` -33,927.14. `base_and_all_options` 77,057,135.82. End 2024-04-29. Description "USAID OVERSEAS CONTRACT".
- [AID294C1200001](https://www.usaspending.gov/award/CONT_AWD_AID294C1200001_7200_-NONE-_-NONE-), DAI. Award Amount 62,740,537.34. `total_outlay` -4,735.08. `base_and_all_options` 62,868,718. End 2024-09-30. Description begins "PEO: 1) REQUEST TO NEGOTIATE AND AWARD THE NEW COMPETITIVENESS PROJECT".

A negative outlay of a few thousand dollars on a sixty- or seventy-million-dollar closed contract is a sign the outlay feed is a correction entry, not the cost of performance. Treat these as missing outlays that happen to be slightly negative, and check the file before treating the whole obligation as unspent. Item 10 covers the negative-outlay set as a group.

## 4. Outlays above obligations

Fifteen awards have award-detail `total_outlay` at least $1 million above `total_obligation`. The excesses sum to about $281 million. The largest is still performing.

**[7200AA19CA00002](https://www.usaspending.gov/award/ASST_NON_7200AA19CA00002_072)**, Family Health International. `type_description` COOPERATIVE AGREEMENT (B). Description "MEETING TARGETS AND MAINTAINING EPIDEMIC CONTROL IS A COOPERATIVE AGREEMENT TO ENABLE THE LOCAL PARTNER INITIATIVE." `date_signed` 2019-03-28. Period of performance start 2019-04-15, end 2027-12-30, `last_modified_date` 2025-01-27. `total_obligation` 925,559,642. `total_outlay` 1,114,125,509.09. Outlays exceed obligations by 188,565,867.09. `base_and_all_options` is null, as usual for assistance.

There are 110 transactions. The first is 2019-03-28, modification 0000, `action_type_description` New Award, `federal_action_obligation` 25,000.00. The next day, modification P001, Continuation, 200,000.00. On 2019-06-25, modification P002, Continuation, 34,200,500.00. The latest in the pull is modification P110 on 2025-01-13, Continuation, 4,226,600.00. The sum of transactions equals 925,559,642.00.

The ratio of current obligations to the first $25,000 action is about 37,000 to 1. That ratio is what a token initial obligation looks like on a large cooperative agreement that is then funded in increments. It is not, by itself, a ceiling increase; assistance awards in this API do not report `base_and_all_options`. The anomaly worth checking is outlays $188.6 million above obligations on an agreement that runs through December 2027. Ordinary explanations: advances or accruals recorded as outlays before the matching obligation, and the known split between the obligation feed and the outlay feed. It is the opposite of an unspent balance.

Twelve of the other fourteen are UNICEF or Family Health International awards, several of them 2024 Bureau for Humanitarian Assistance awards still inside or just past their end dates. The next largest excess is [720BHA24IO00194](https://www.usaspending.gov/award/ASST_NON_720BHA24IO00194_072) in that group: obligations 54,500,000, outlays 89,701,662.21, end 2025-07-31. Same pattern, smaller dollars: worth checking as a reporting mismatch on humanitarian PIOs.

## 5. Noncompetitive and other-than-full-and-open actions, by recipient

On contracts, award-detail `extent_competed` (latest action) and `total_obligation`:

| Code | Awards | `total_obligation` |
| --- | --- | --- |
| A, FULL AND OPEN COMPETITION | 498 | about $22.77 billion |
| CDO, COMPETITIVE DELIVERY ORDER | 96 | about $1.84 billion |
| NDO, NON-COMPETITIVE DELIVERY ORDER | 12 | about $180.7 million |
| C, NOT COMPETED | 21 | about $101.5 million |
| F, COMPETED UNDER SAP | 19 | about $71.9 million |
| D, FULL AND OPEN AFTER EXCLUSION OF SOURCES | 2 | about $47.2 million |
| G, NOT COMPETED UNDER SAP | 17 | about $11.2 million |
| B, NOT AVAILABLE FOR COMPETITION | 2 | about $8.4 million |

Codes C, G, NDO, and B together are about $302 million. Chemonics accounts for 13 of those awards and about $234.8 million of Award Amount. DAI accounts for 20 awards and about $57.2 million. The rest of the not-competed codes are under $5 million per recipient (Microsoft about $4.7 million, IFES about $4.2 million, Zinc Network $500,000).

IDVs are almost all extent A. The GHSC vehicle in item 1 is full and open with 2 offers.

Largest individual actions worth checking:

**[AIDEPPI040400020](https://www.usaspending.gov/award/CONT_AWD_AIDEPPI040400020_7200_AIDEPPI000400020_7200)** is the $145.4 million NDO / minimum-guarantee order in item 3. Three offers are recorded on a noncompetitive delivery order. The fair-opportunity exception, not the offer count, is what the code says was used.

**[7200AA22F00009](https://www.usaspending.gov/award/CONT_AWD_7200AA22F00009_7200_7200AA19D00015_7200)**, Chemonics. `total_obligation` 79,804,025.56. `total_outlay` 78,553,195.31. `base_and_all_options` 180,209,994. `date_signed` 2022-02-17. End 2023-09-15. Description "OVERSEAS CONTRACT". `extent_competed` A, FULL AND OPEN COMPETITION, and on the same latest transaction `fair_opportunity_limited` ONE, ONLY ONE SOURCE - OTHER, `number_of_offers_received` 1. Parent award in the generated id is `7200AA19D00015`. The anomaly is the pair of codes: full and open, and only one source, with one offer. Ordinary explanation: extent competed on a task order is often copied from the parent IDIQ competition, while fair-opportunity limited describes the order. Outlays nearly match obligations, so this is a competition-code question, not an unspent-balance question. Two other latest transactions also say full and open and only-one-source; the next by dollars is [AIDGHHI040700043](https://www.usaspending.gov/award/CONT_AWD_AIDGHHI040700043_7200_AIDGHHI000700043_7200), FHI, obligation 13,781,318.70, offers 1.

**[72011722C00002](https://www.usaspending.gov/award/CONT_AWD_72011722C00002_7200_-NONE-_-NONE-)**, Chemonics. `total_obligation` 32,792,490. `total_outlay` 24,264,610.45. `base_and_all_options` 49,696,117. `date_signed` 2022-09-19. End 2025-02-13. `extent_competed` C, NOT COMPETED. `other_than_full_and_open` URG, URGENCY (FAR 6.302-2). `solicitation_procedures` SSS, ONLY ONE SOURCE. `number_of_offers_received` 1. Description begins "RCRA'S GOAL IS TO STIMULATE A SUSTAINABLE AND INCLUSIVE RECOVERY FROM THE REGIONAL CRISIS CAUSED BY THE RUSSIAN INVASION OF UKRAINE". Modification P00006 on 2025-05-30 is TERMINATE FOR CONVENIENCE with `federal_action_obligation` 0. Urgency is a statutory exception that is supposed to be documented. Worth checking that the justification file matches the FPDS code. The September 19, 2022 signature is also in the fiscal-year-end window.

Democracy and governance awards with the same not-competed codes, smaller dollars:

- [AID176C1000003](https://www.usaspending.gov/award/CONT_AWD_AID176C1000003_7200_-NONE-_-NONE-), DAI. Description "KYRGYZSTAN PARLIAMENTARY STRENGTHENING PROGRAM FOR AWARD TO DAI". `total_obligation` 7,001,552.37. `base_and_all_options` 7,139,740. `date_signed` 2010-09-20. End 2024-03-07. `extent_competed` C, NOT COMPETED. `other_than_full_and_open` ONE, ONLY ONE SOURCE-OTHER (FAR 6.302-1 OTHER). `solicitation_procedures` SSS, ONLY ONE SOURCE. Offers 1. Award-detail `total_outlay` is null; Parquet Total Outlays is 0, which means the detail outlay is empty. Modification 12 on 2024-03-07, FUNDING ONLY ACTION, `federal_action_obligation` -138,187.63.
- [AID613C1500004](https://www.usaspending.gov/award/CONT_AWD_AID613C1500004_7200_-NONE-_-NONE-), International Foundation for Electoral Systems. Description "IGF::OT::IGF STRENGTHENING ELECTION ADMINISTRATION AND CIVIC PARTICIPATION (SEAP) PROGRAM." `total_obligation` 3,901,742. `total_outlay` 408,296.08. `base_and_all_options` 4,750,000. `date_signed` 2015-09-28. End 2019-09-30. `extent_competed` C, NOT COMPETED. `other_than_full_and_open` ONE, ONLY ONE SOURCE-OTHER (FAR 6.302-1 OTHER). Offers 1. Outlays are about 10 percent of obligations on an award that ended in 2019.
- [72062319C00006](https://www.usaspending.gov/award/CONT_AWD_72062319C00006_7200_-NONE-_-NONE-), Chemonics. Description "STRENGTHENING PUBLIC ACCOUNTABILITY IN PARLIAMENT (DAMAL)". `total_obligation` 2,479,290. `total_outlay` 2,383,429.81. `date_signed` 2019-09-12. End 2021-05-15. `extent_competed` C, NOT COMPETED. `other_than_full_and_open` URG, URGENCY (FAR 6.302-2). Offers 1. Outlays are close to obligations. The base date is September 12.

Ordinary explanations for this whole group: sole-source and urgency awards are legal when the justification fits (follow-on, unique capability, unusual and compelling urgency); SAP noncompetitive awards under $250,000 are a normal small-purchase path (`other_than_full_and_open` SP2, SAP NON-COMPETITION (FAR 13), appears on the smaller rows); and minimum-guarantee task orders are an IDIQ feature. The check is whether the written justification matches the code, especially on the parliamentary, election, and urgency awards above, and whether the $79.8 million order's "full and open" and "only one source" refer to the vehicle and the order respectively.

## 6. Obligations dated at fiscal year-end

Federal fiscal years end September 30. Among 2,009 awards with positive Award Amount (those amounts sum to $39,784,708,918.09):

- 580 awards, 28.87 percent, have `base_obligation_date` in September. Their Award Amount sums to $8,647,828,429.96, 21.74 percent of positive Award Amount. September is one month of twelve.
- September 28 through 30 accounts for 225 awards and $3,166,157,699.14.
- September 24 through 30 accounts for $5,047,526,407.35.

Dropping every positive award of $100 million or more, September is still 26.8 percent of the remaining dollars and 28.8 percent of the remaining awards. The September pile is not an artifact of one giant award. (April holds more dollars than September only because the two GHSC task orders were signed April 16 and 17, 2015.)

In the 996-award transaction pull, positive `federal_action_obligation` with an action date of September 24 through 30 sums to about $4.01 billion. The largest such transactions:

| Award | Action date | Modification | `action_type_description` | `federal_action_obligation` |
| --- | --- | --- | --- | --- |
| [AIDOAATO1500007](https://www.usaspending.gov/award/CONT_AWD_AIDOAATO1500007_7200_AIDOAAI1500004_7200) | 2020-09-30 | 57 | FUNDING ONLY ACTION | 276,759,804.00 |
| Same | 2021-09-29 | 77 | FUNDING ONLY ACTION | 271,852,407.00 |
| [AID267C000700505](https://www.usaspending.gov/award/CONT_AWD_AID267C000700505_7200_-NONE-_-NONE-) | 2007-09-29 | 3 | OTHER ADMINISTRATIVE ACTION | 130,000,000.00 |
| Same | 2007-09-29 | 1 | FUNDING ONLY ACTION | 97,055,200.00 |
| AIDOAATO1500007 | 2023-09-28 | 112 | FUNDING ONLY ACTION | 65,308,648.00 |

[AID267C000700505](https://www.usaspending.gov/award/CONT_AWD_AID267C000700505_7200_-NONE-_-NONE-), DAI, description "TO SUPPORT THE IRAQ RAPID ASSITANCE PROGRAM (IRAP)." Award Amount 303,000,000. `total_outlay` null. `base_and_all_options` 2,386,458,000. `base_exercised_options` 1,968,087,000. `date_signed` 2007-09-27. End 2010-09-30. Two actions on 2007-09-29 sum to $227,055,200 of the $303,000,000.

This is the most ordinary pattern on the list. Annual and no-year foreign-assistance money is routinely obligated in the last weeks of the fiscal year so that it is recorded before the appropriation clock runs out. A September 30 funding-only modification on a multi-year order is what incremental funding looks like. The anomaly worth checking is only whether a particular last-week action also extended a period or raised a ceiling in a way the file does not support. On the HIV task order, the September actions above are funding-only, with ceiling changes on other modifications (item 1).

## 7. Where the democracy, governance, and media dollars sit

**All dollars in the ledger.** Four recipients are 95.17 percent of Award Amount:

| Recipient | Awards | Award Amount | Share |
| --- | --- | --- | --- |
| CHEMONICS INTERNATIONAL, INC. | 426 | 18,770,430,742.40 | 47.18% |
| FAMILY HEALTH INTERNATIONAL | 270 | 7,494,610,836.92 | 18.84% |
| DAI GLOBAL LLC | 320 | 6,729,658,253.44 | 16.92% |
| UNICEF | 624 | 4,868,078,567.00 | 12.24% |

That concentration is the selection rule. These names appear in the files, and the pipeline then keeps every USAID award for the matched recipient. Most of those descriptions are health, agriculture, humanitarian, or economic-growth work.

**Description screen for democracy, governance, and media.** An award was counted when the description matched democracy, elections, voters, civil society, human rights, rule of law, parliament, political parties, judiciary, civic, anti-corruption, or governance, or a media term (media, journalism, disinformation, misinformation, broadcast, newsroom, press freedom, community radio). "Democratic republic" was removed before the democracy test. Governance phrases led by water, land, forest, economic, corporate, environmental, resource, or health were left out. Five further awards were left out after reading the hit in context: basic-education "governance, accountability, and transparency" on [AID660C1500001](https://www.usaspending.gov/award/CONT_AWD_AID660C1500001_7200_-NONE-_-NONE-) ($135.3 million); "democratic Palestinian health sector" on [AID294C000800225](https://www.usaspending.gov/award/CONT_AWD_AID294C000800225_7200_-NONE-_-NONE-); media as a creative industry on [72011721C00001](https://www.usaspending.gov/award/CONT_AWD_72011721C00001_7200_-NONE-_-NONE-); mass-media health campaigns on [72064122CA00001](https://www.usaspending.gov/award/ASST_NON_72064122CA00001_072); and migration "governance capacity" on [72051421F00018](https://www.usaspending.gov/award/CONT_AWD_72051421F00018_7200_72051421D00008_7200). CFDA in this ledger is mostly blank or 98.001, so the description is the only program clue, and it is the latest action's text.

That screen is 305 awards and $2,595,857,609.08 of Award Amount, about 6.5 percent of the ledger.

| Recipient | Award Amount on the screen | Share of the screen |
| --- | --- | --- |
| DAI GLOBAL LLC | 831,023,826.21 | 32.0% |
| CHEMONICS INTERNATIONAL, INC. | 400,263,977.03 | 15.4% |
| FREEDOM HOUSE, INC. | 318,401,538.00 | 12.3% |
| FAMILY HEALTH INTERNATIONAL | 300,780,675.00 | 11.6% |
| INTERNEWS NETWORK | 264,826,887.00 | 10.2% |

The top three are 59.7 percent. The top five are 81.5 percent. Chemonics, FHI, DAI, and UNICEF together are 59.1 percent of the screened dollars. Named democracy, elections, human-rights, and media organizations in the ledger (Freedom House, Internews, NDI, IFES, IRI, ICNL, Asia Foundation, ABA, BBC Media Action, Zinc, Article 19, NED, German Marshall Fund), counting only their screened awards, are 40.9 percent.

The largest screened award is [AID267H1700001](https://www.usaspending.gov/award/CONT_IDV_AID267H1700001_7200), DAI, description "IRAQ GOVERNANCE PERFORMANCE AND ACCOUNTABILITY PROJECT - IGPA", Award Amount 172,010,152, an IDV (end date null in the search row). Next in this subject area, already in item 3, is Internews I-STREAM at $81.3 million with outlays of $15.6 million.

The anomaly worth checking is interpretive. A chart of "money in the USAID Files" that uses the full $39.8 billion will show four implementers. A chart limited to descriptions that actually say democracy, governance, elections, human rights, or media still shows DAI and Chemonics ahead of Freedom House and Internews, because USAID places a lot of that work through large contracts. Both facts can be true. The screen will miss awards whose latest description is generic ("USAID OVERSEAS CONTRACT", "IGF::OT::IGF") and will still include some local-governance and service-delivery work that a DRG bureau would not count. It is a description test, not a sector code.

## 8. Amounts that land just under $10 million, and $25,000 that is not a small award

No same-day cluster in this ledger looks like a split under the micro-purchase threshold or the simplified-acquisition threshold. Same-recipient, same-day groups with positive Award Amount are mostly large separate orders (the two GHSC task orders on 2015-04-17) or bundles of UNICEF program awards. A search for two or more awards to the same recipient on the same day, each between $200,000 and $250,000, returned none.

What does show up is a landing on $9,999,999, and a set of IDV rows whose Award Amount is $0 or $25,000 while the ceiling is in the billions.

**[AID623IO1500001](https://www.usaspending.gov/award/ASST_NON_AID623IO1500001_072)**, UNICEF. Description "NEW ALTERNATIVE BASIC EDUCATION (ABE) CURRICULUM FOR GRADES 1-8". `type_description` OTHER REIMBURSABLE, CONTINGENT, INTANGIBLE, OR INDIRECT FINANCIAL ASSISTANCE. `total_obligation` 9,999,999 exactly. `total_outlay` 2,960,204.92. `date_signed` 2015-09-29. End 2020-09-29. `last_modified_date` 2026-01-06. The transactions do not start at $9,999,999. Modification 0000 on 2015-09-29, New Award, `federal_action_obligation` 6,357,034.00. Modification 0005 on 2018-07-05, Continuation, 2,500,000.00. Modification 0006 on 2019-10-18, Continuation, 1,142,965.00. Those three sum to 9,999,999.00. The last positive action is sized so the agreement total sits $1 under $10,000,000. Worth checking against whatever approval or notification line applied to that PIO. Ordinary explanations: a $10 million ceiling with $1 left unobligated, or a round program total written as 9,999,999 so that it displays under 10,000,000. The same day, UNICEF also has [AIDOFDAIO1500080](https://www.usaspending.gov/award/ASST_NON_AIDOFDAIO1500080_072) at 9,006,600 and [AIDOFDAIO1500095](https://www.usaspending.gov/award/ASST_NON_AIDOFDAIO1500095_072) at 1,987,937, both described as humanitarian assistance. Those are separate program awards, not slices of the education PIO.

**[AID660IO1600001](https://www.usaspending.gov/award/ASST_NON_AID660IO1600001_072)**, UNICEF. `total_obligation` 9,999,180, all of it on modification 0000, 2016-02-08, New Award. Later modifications are $0. `total_outlay` 70,396.67. End 2018-10-31. `last_modified_date` 2026-01-06. The obligation is $820 under $10,000,000, and the populated outlay is $70,396.67 on an award that ended in 2018. That is the threshold pattern and the outlay-gap pattern on the same row. The 2026 `last_modified_date` has no matching positive transaction; the last transaction is modification 0004 on 2021-06-03 with `federal_action_obligation` 0.

**IDV minimums.** Forty awards have Award Amount exactly 25,000, and 39 of them are IDVs (19 Chemonics, 12 DAI, 7 FHI, 1 NORC). Award-detail ceilings on those vehicles are often $1 billion to $5 billion, with `number_of_offers_received` in the teens or twenties. Examples, all extent A, FULL AND OPEN COMPETITION:

- [7200AA19D00018](https://www.usaspending.gov/award/CONT_IDV_7200AA19D00018_7200) and [7200AA19D00015](https://www.usaspending.gov/award/CONT_IDV_7200AA19D00015_7200), each `total_obligation` 25,000, each `base_and_all_options` 2,500,000,000, each offers 14, descriptions "INITIAL OBLIGATION FOR INDIVIDUAL IDIQ AWARDS UNDER SWIFT 5."
- [7200AA24D00013](https://www.usaspending.gov/award/CONT_IDV_7200AA24D00013_7200), `total_obligation` 50,000, `base_and_all_options` 5,000,000,000, offers 21.

The $25,000 is the minimum guarantee recorded as Award Amount. The ordering ceiling is `base_and_all_options`. Adding those ceilings across holders double-counts a shared vehicle maximum: several pairs in this extract carry the identical ceiling and the same offer count. The GHSC vehicle in item 1 is the case where the ceiling itself changed by billions after award. The anomaly worth checking, for the rest, is only a reader adding Award Amount and thinking the vehicle was a $25,000 contract, or adding ceilings and thinking each holder was authorized for the full shared maximum.

## 9. Obligations dated after the recorded end of performance

Using the current award-detail `period_of_performance.end_date`, 17 awards in the transaction pull have at least one positive `federal_action_obligation` with `action_date` after that end. They sum to $26,391,891.79. On the three GHSC task orders, walking FPDS completion dates in order, no positive obligation or positive ceiling delta is signed after the completion date then in effect. Extensions are recorded before the old end.

The largest current-end exception is [AIDDOTI020300004](https://www.usaspending.gov/award/CONT_AWD_AIDDOTI020300004_7200_AIDDOTI000300004_7200), DAI. Description "TO IMPLEMENT A TWO YEAR PROGRAM IN SUDAN." `type_description` DELIVERY ORDER. `total_obligation` 49,751,928.16. `total_outlay` null. `base_and_all_options` 51,031,054.16. `date_signed` 2005-03-29. `period_of_performance.end_date` 2008-01-31. `potential_end_date` 2016-09-30. `last_modified_date` 2016-09-29. `extent_competed` CDO, COMPETITIVE DELIVERY ORDER. Offers 5.

Modification 5, action date 2010-01-21, `action_type_description` FUNDING ONLY ACTION, `federal_action_obligation` 10,900,000.00, description beginning "THE PURPOSE OF THIS MODIFICATION IS TO ADD INCREMENTAL FUNDING FROM THE OFFICE OF TRANSITION INITIAT". That is almost two years after the recorded end. Later closeout actions are modification 11 on 2012-03-16, CLOSE OUT, -1,279,126.00, and modification 12 on 2016-09-29, CLOSE OUT, -56,108.84. The $10.9 million was not removed at closeout. The anomaly worth checking is an incremental funding action dated after the end date the award detail still shows. Ordinary explanations: the period was extended and the end date in USAspending was not updated (the `potential_end_date` of 2016-09-30 matches the closeout action, which is a strange place for a potential end), or the 2010 action funded work already performed. The null outlay means the cost of that work is not in this extract.

The other after-end amounts are smaller. The most recent is [AID656C1700001](https://www.usaspending.gov/award/CONT_AWD_AID656C1700001_7200_-NONE-_-NONE-), DAI, modification 14 on 2025-07-25, FUNDING ONLY ACTION, `federal_action_obligation` 42,068.48, description "THIS ACTION IS TO PROVIDE INCREMENTAL FUNDING FOR THE AMOUNT OF  $42,068.48.", against `period_of_performance.end_date` 2023-09-22. Small dollars, recent date, same shape.

Two Parquet rows have `end_date` before `start_date`, both small deobligation actions recorded as their own award ids: [AIDPCEI039900002](https://www.usaspending.gov/award/CONT_AWD_AIDPCEI039900002_7200_AIDPCEI009900002_7200), DAI, Award Amount -50,748.42, start 2012-06-13, end 2002-09-30, description "EXCESS FUNDS DEOBLIGATION OF $50748.42."; and [AIDPCEI019900003](https://www.usaspending.gov/award/CONT_AWD_AIDPCEI019900003_7200_AIDPCEI009900003_7200), Chemonics, Award Amount -485.01, start 2017-05-02, end 2000-04-30, description "DE-OBLIGATION IN THE AMOUNT OF $485.01 FOR CLOSEOUT". Those dates are what a closeout modification looks like when it is stored as a separate award whose period fields point at the old parent. Nine awards in the ledger have negative Award Amount; they sum to -871,870.39. The largest is [AID623C009300161](https://www.usaspending.gov/award/CONT_AWD_AID623C009300161_7200_-NONE-_-NONE-), Chemonics, Award Amount -656,043.96, description "DEOBLIGATE THE UNUSED REMAINING AMOUNT".

## 10. Negative outlays

Sixty-two awards have a negative award-detail `total_outlay`. The values match Parquet Total Outlays. They sum to -2,311,641.21. Every one of them is small next to its obligation. The largest:

| Award | Recipient | `total_obligation` | `total_outlay` | End |
| --- | --- | --- | --- | --- |
| [AID669A001000116](https://www.usaspending.gov/award/ASST_NON_AID669A001000116_072) | Family Health International | 66,964,179 | -391,754.90 | 2016-02-28 |
| [AID617C1300003](https://www.usaspending.gov/award/CONT_AWD_AID617C1300003_7200_-NONE-_-NONE-) | Chemonics | 20,438,785.34 | -263,271.90 | 2018-03-26 |
| [AIDOAAA1000051](https://www.usaspending.gov/award/ASST_NON_AIDOAAA1000051_072) | Family Health International | 17,453,014 | -213,053.53 | 2015-09-29 |
| [AID620A001000017](https://www.usaspending.gov/award/ASST_NON_AID620A001000017_072) | Family Health International | 77,971,039 | -210,564.93 | 2016-12-31 |
| [AID674A001000117](https://www.usaspending.gov/award/ASST_NON_AID674A001000117_072) | Freedom House, Inc. | 14,016,936 | -118,995.55 | 2017-11-30 |

[AID669A001000116](https://www.usaspending.gov/award/ASST_NON_AID669A001000116_072) is "TO PROVIDE DVELOPMENT AND SUPPORT FOR EFFECTIVE TEACHERS IN LIBERIA", `date_signed` 2010-04-30, `last_modified_date` 2025-03-05. A negative cumulative outlay of $391,754.90 on a $67.0 million award that ended in 2016 is an anomaly worth checking because a cumulative outlay field should not sit below zero if it holds gross disbursements. Ordinary explanation: the field holds a net of a refund, an advance recovery, or a correcting entry, and the gross outlays were never loaded. The same reading applies to the Freedom House human-rights award in the table (`last_modified_date` style late touches show up on several of these). The GHSC IDIQ's `total_outlay` of -4,802.96 on `total_obligation` 0 is the same sign, on a vehicle whose money sits on the task orders.

## Checks that came back ordinary

- Transaction sums match award-detail `total_obligation`, and that figure matches Parquet Award Amount, within $1 on all 996 awards whose transactions were pulled.
- Where both outlay fields are numeric, they match within $1. The ledger's 388 exact zeros are empty detail outlays.
- Same-day award groups do not cluster just under $10,000, $150,000, or $250,000.
- On the GHSC task orders, positive obligations were not signed after the completion date then in effect. The period moves first, then the money.
- Full and open competition, latest-action code A, covers about $22.77 billion of contract obligations. The not-competed codes are about $302 million.
- September funding is large and repeated. It matches how annual appropriations are obligated. It becomes interesting only together with a ceiling change or a termination, which are items 1 and 2.

## Caveats

- The extract is recipient-name matches to the USAID Files, at the pipeline's confidence rules. It is not the set of awards that funded the activities described in those files. Global Disinformation Index, YouTube, IREX, and Alphabet are absent from the money tables, as the project README says.
- Award-detail competition fields are the latest action. A later administrative modification can drop `number_of_offers_received` to null while leaving extent competed as full and open. Offers cited from FPDS are modification 0.
- Ceiling history was reconstructed from FPDS only for `AIDOAAI1500004` and its three large task orders. Other contracts have a current `base_and_all_options` in the award detail; their modification-by-modification ceiling path was not pulled.
- Assistance awards have no `base_and_all_options` and no extent-competed field in this API, so "sole source" for grants and cooperative agreements is not visible here.
- `total_outlay` null is unknown, not zero. Outlay reporting for older contracts is thin even when a number is present. A low ratio on an award that ended before about 2019 is weak evidence of an unspent balance.
- Subaward rows for at least [AID620A1100002](https://www.usaspending.gov/award/ASST_NON_AID620A1100002_072) and Freedom House [AIDOAAA1600044](https://www.usaspending.gov/award/ASST_NON_AIDOAAA1600044_072) (Award Amount 15,950,081; subaward rows that sum far above the prime, including repeated `AID056-…` identifiers on a single action date with stepped amounts) repeat cumulative amounts. Summing `subawards.amount` overstates those primes.
- IDV `base_and_all_options` is an ordering ceiling. Sibling awards often carry the same ceiling. Those figures are not obligations and should not be added across holders.
- The description screen in item 7 is the latest transaction's text. Generic descriptions hide programs; a single word such as "governance" can pull in an education or health award. The five exclusions are listed so the $2.60 billion can be rebuilt.
- Live USAspending and FPDS values were read on November 30, 2026. A later modification will move the current totals. The Parquet file is the ledger's snapshot; on the fields compared here it matched the API that day.
