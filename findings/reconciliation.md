# Reconciliation

This pass compares the explorer with USAspending award-detail fields and with recipient-level `spending_over_time`. A gap is outside the check when the difference is over $1,000,000 or over 1 percent. Award Amount is the search field. It is checked against `total_obligation`. Outlays are checked against `total_outlay` where the detail record has one. The filed subaward sum is every stored prime line, which is what `total_subaward_amount` adds. The counted subaward sum is the one-total-per-subaward rule below.

The figures in "Before" are the totals on the site before this pass. The figures in "After" are the tables this pass publishes.

## Before and after

| | Before | After |
| --- | ---: | ---: |
| Prime awards in the money totals | 2,141 | 2,492 |
| Recipient registrations in those totals | 28 | 35 |
| Award Amount | $40,174,769,176.83 | $45,813,199,540.31 |
| Outlays | $19,567,773,834.61 | $20,979,253,479.47 |
| spending_over_time | $39,939,223,502.19 | $42,774,283,416.00 |
| Prime subaward lines, every stored dollar | not published as its own total | $15,597,773,425.59 |
| Positive prime subaward lines | $13,575,977,195.44 | $15,804,810,541.99 |
| Counted subawards | $11,423,207,866.30 | $14,158,097,224.11 |

The before `spending_over_time` was a legal-name search. The after figure is limited to recipients that have a UEI, and a second UEI is left out when that search repeats the first registration. Award Amount on the after row includes three registrations with no UEI, summing to $8,575,937. Those are not in the spending comparison. The UEI Award Amount used beside `spending_over_time` is $45,804,623,603.31.

## What changed in the match

Ampersands, the word "and", punctuation, a leading "The", and a parenthetical acronym are folded in every name rule. `CONSORTIUM FOR ELECTIONS & POLITICAL PROCESS STRENGTHENING` and the same name spelled with "AND" are one recipient. The bare acronym CEPPS is still not a match. A legal suffix is not stripped when the two names use different suffixes, so `THE CARNEGIE LLC` is not Carnegie Corporation.

CEPPS is now in the totals: UEI `E3U6WMW4XSK7`, 254 awards, Award Amount $3,793,346,571.33.

`THE JOHNS HOPKINS UNIVERSITY`, UEI `FTMTDMBR29C7`, is included as its own registration: 83 awards, Award Amount $1,688,651,098.15. `JOHNS HOPKINS UNIVERSITY`, UEI `VKFFX1Q2W2K2`, stays separate at $16,053,563.02. `JOHNS HOPKINS UNIVERSITY (JHU)`, UEI `QZNCKH32DB33`, is $300,000. The recipient page lists each UEI and the combined total.

A second UEI on a legal name that was already included is now linked instead of being stored and then left out of the totals. That added American Bar Association UEI `L6R3PLXVANN9` ($4,900,000, one award) and The Asia Foundation UEI `VF7NGC4WCMR3` ($6,128,470, one award).

## Family Health International, the second UEI

`FAMILY HEALTH INTERNATIONAL (FHI)`, UEI `HHNXTKC5P8N9`, is rolled into the FHI 360 entity and is also shown on its own.

Evidence for treating it as the same organization:

- The USAspending profile for `FAMILY HEALTH INTERNATIONAL`, UEI `VRAASTY11EA3`, lists "FAMILY HEALTH INTERNATIONAL (FHI)" as an alternate name.
- The SAM parent path recorded for `HHNXTKC5P8N9` is `VRAASTY11EA3`.
- The award-detail parent field on the child awards is empty. The rollup uses the profile and the SAM path, not an invented parent column on the award.

The dollars stay on the UEI that received them.

| Registration | UEI | Awards | Award Amount |
| --- | --- | ---: | ---: |
| FAMILY HEALTH INTERNATIONAL | VRAASTY11EA3 | 270 | $7,494,610,836.92 |
| FAMILY HEALTH INTERNATIONAL (FHI) | HHNXTKC5P8N9 | 6 | $127,720,367.00 |
| Combined |  | 276 | $7,622,331,203.92 |

One of the six child awards had a blank UEI and the exact name `FAMILY HEALTH INTERNATIONAL (FHI)`. That name has only one known UEI, so the blank was filled with `HHNXTKC5P8N9`. It was not moved onto `VRAASTY11EA3`.

## Subawards

A FFATA report states the total amount of the subaward. The counted rule, for each prime, subaward number, and subrecipient:

- A later positive amount that is at least 80 percent of the running total replaces it.
- A smaller positive amount is added.
- A negative amount is added, so a trailing negative does not erase the earlier total.
- A zero does not erase the subaward.
- An exact repeat of the same amount on the same day is kept once.
- A subrecipient-search row is not added on top of the prime's own line.

`total_subaward_amount` still adds every stored line. The filed sum matches that field. The counted sum is lower where reporters restated a cumulative total.

Checked awards:

- `AID620A1100002`. Every stored prime line sums to $1,295,618,276.32, which equals `total_subaward_amount`. The counted total is $557,145,427.62. The previous rule, which dropped a subaward when the latest line was negative or zero, had counted $195,735,658.48.
- `AID615A1600011`, Kisumu Medical and Education Trust. The $23,444,620 report is counted once. The earlier $448,846 is an older restatement. The exact duplicate is dropped. The trailing-negative case no longer wipes the subaward.
- `AID278A001000407`. Three prime lines sum to $182,015,000, and all three are counted. The same three lines also exist from the subrecipient search and are not added again.

## Overview reconciliation

| Comparison | Explorer | USAspending | Difference | In the check |
| --- | ---: | ---: | ---: | --- |
| Award Amount vs `total_obligation` | $45,813,199,540.31 | $45,813,199,540.31 | $0.00 | yes |
| Outlays vs `total_outlay` | $20,979,253,479.47 | $20,979,253,479.47 | $0.00 | yes |
| Every prime subaward line vs `total_subaward_amount` | $15,597,773,425.59 | $15,597,773,425.59 | $0.00 | yes |
| Counted subawards vs `total_subaward_amount` | $14,158,097,224.11 | $15,597,773,425.59 | −$1,439,676,201.48 (−9.23%) | no |
| UEI Award Amount vs `spending_over_time` | $45,804,623,603.31 | $42,774,283,416.00 | $3,030,340,187.31 (7.08%) | no |

The counted-subaward gap is the restatement rule. Matching `total_subaward_amount` by adding every restatement again would put the same subaward in the total more than once. `AID620A1100002` is the largest example: the filed sum is $1,295,618,276.32 and the prime obligation is $439,352,465.00.

The `spending_over_time` gap is the difference between a current lifetime obligation and transactions with an action date from 2007-10-01 through 2026-09-30. Obligations dated before that window are in Award Amount and are not in the fiscal-year series. Transactions inside the window are not always equal to the current obligation. The series is not forced to equal Award Amount.

## Recipients

Thirty-five registrations are in the money totals.

| Comparison | Inside $1,000,000 and 1% | Outside |
| --- | ---: | ---: |
| Award Amount vs `total_obligation` | 35 | 0 |
| Outlays vs `total_outlay` | 35 | 0 |
| Every stored prime line vs `total_subaward_amount` | 35 | 0 |
| Counted subawards vs `total_subaward_amount` | 22 | 13 |
| Award Amount vs `spending_over_time` | 12 | 23 |

The 12 spending rows inside the check include three registrations with no UEI and the second American Bar Association UEI. Those four are not a numeric match. The name search, or a UEI search that repeats the other registration, is not used as their recipient total. Eight UEI registrations match `spending_over_time` within $1,000,000 and 1 percent. Twenty-three do not. Each of those 23 is a lifetime obligation against the UEI's transaction series. The larger ones:

| Recipient | Award Amount | spending_over_time | Difference | Obligations dated before 2007-10-01 |
| --- | ---: | ---: | ---: | ---: |
| FAMILY HEALTH INTERNATIONAL | $7,494,610,836.92 | $6,370,238,326.22 | $1,124,372,510.70 | $671,066,296.65 |
| DAI GLOBAL LLC | $6,729,658,253.44 | $5,709,267,129.60 | $1,020,391,123.84 | $1,380,763,901.75 |
| CHEMONICS INTERNATIONAL, INC. | $18,770,430,742.40 | $18,243,780,360.34 | $526,650,382.06 | $1,215,970,379.86 |
| CEPPS | $3,793,346,571.33 | $3,671,476,334.33 | $121,870,237.00 | $181,396,711.00 |
| THE JOHNS HOPKINS UNIVERSITY | $1,688,651,098.15 | $1,606,430,334.17 | $82,220,763.98 | $127,935,531.23 |
| UNICEF | $4,868,078,567.00 | $4,802,641,190.00 | $65,437,377.00 | $521,181,489.00 |

On FHI, DAI, Chemonics, and UNICEF, the pre-window obligations and the in-window transactions do not land on the same number. Award Amount remains `total_obligation`. It was not replaced with the fiscal-year series.

The counted-subaward gaps are all in the same direction: the counted total is lower than `total_subaward_amount`. The largest are FHI −$957,559,701.58, Freedom House −$164,001,896.01, CEPPS −$163,252,925.42, and Chemonics −$112,558,878.03.

Registrations left out of the spending comparison:

- `FREEDOM HOUSE  INC.` (two spaces, no UEI), Award Amount $5,645,660. The award detail has no UEI. It is not merged onto `FREEDOM HOUSE, INC.`, UEI `LAMCXMJQUMG3`.
- `GERMAN MARSHALL FUND`, no UEI, Award Amount $2,430,277.
- `NATIONAL DEMOCRATIC INSTITUTE`, no UEI, Award Amount $500,000. A name search on that short string also matches National Democratic Institute for International Affairs, which is already its own row.
- American Bar Association UEI `L6R3PLXVANN9`, Award Amount $4,900,000. A search on that UEI returns awards that carry UEI `D2KUZ2RYLJJ6`. That series stays on `D2KUZ2RYLJJ6`.

Google LLC still has a recipient match and no USAID award rows. Its name-search spending is not added to the overview.

## Flags

The award table stores these notes. The counts are the matched awards.

| Flag | Awards | What it means |
| --- | ---: | --- |
| Pre-2017 outlays incomplete | 1,068 | The award started before 2017-01-01, Award Amount is positive, and Total Outlays is blank or zero. |
| Award Amount differs from the obligation | 0 | Award Amount and `total_obligation` differ by more than one dollar. |
| Negative outlay | 78 | Total Outlays is negative. Those outlays sum to −$2,744,188.82. |
| Subawards exceed the prime | 86 | The counted subawards are above the obligation and, when the detail has a positive all-options ceiling, above that ceiling too. |
| Masked prime recipient | 0 | The prime name is a Miscellaneous Foreign Awardees, Domestic Awardees, undisclosed, or multiple-recipients placeholder. |

Masked subrecipient names account for 267 counted lines and $214,760,002.86. The subaward table marks those names.

Awarding office is populated on 1,911 of 2,492 awards, across 110 office names. The other 581 detail records have no `office_agency_name`.

## Pages

The data notes page states what Award Amount, outlays, and subawards are, links each flag to the award table, and shows the overview reconciliation plus every recipient row outside the check. The flow diagram draws dollar labels on the larger links and leaves a label off when it would sit on another label. The amount stays on hover.
