# Subaward chains and recipient entities

Anomaly notes from the committed USAID Files ledger (USAspending primes and subawards for organizations named in the November 24, 2026 USAID Files release) plus a follow-up pull on November 30, 2026. Each item below is an anomaly worth checking. None of them is a finding that money was misspent. The innocent explanations are part of the record, not a leftover.

Figures are copied from USAspending award detail, the USAspending subaward list, the USAspending subaward download, or the public SAM.gov entity lookup. They are not estimates.

## What was pulled

The committed extract requested prime-to-subaward lines for 608 of 2,085 awards. All 608 paginations finished. Recipients with more than 120 USAID awards in the extract were limited to the 40 largest awards plus any award id printed in a file. That left 1,477 awards unexpanded, all of them at four recipients:

| Recipient | UEI | Awards in the extract | Already expanded | Pulled this pass | Of those, with at least one subaward row | New rows |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Chemonics International, Inc. | DSUSFJFR9A33 | 426 | 43 | 383 | 119 | 642 |
| DAI Global LLC | JKMEF5QVJK24 | 320 | 40 | 280 | 134 | 1,475 |
| Family Health International | VRAASTY11EA3 | 270 | 40 | 230 | 121 | 2,420 |
| UNICEF | MRMSDA8LK7H5 | 624 | 40 | 584 | 0 | 0 |

The new rows came from `POST https://api.usaspending.gov/api/v2/subawards/` with `award_id` set to each unexpanded `generated_internal_id`. Every one of the 1,477 calls finished inside the page cap. UNICEF’s 584 unexpanded awards returned no subaward rows.

A second pull, `POST https://api.usaspending.gov/api/v2/download/awards/` with `spending_level` `subawards`, covered 2,478 award ids: every award in the committed table, plus prime award ids that appear only because a file-named organization is the subrecipient. That download returned 22,526 subaward rows with UEI, address, country, parent name, business types, and the five highly compensated officer fields. Subawardee UEI was populated on all 22,526 rows. Officer name 1 was populated on 364 rows.

SAM.gov’s detailed entity view (`/view-entity-details/v3/api/entity/{uei}`) returned HTTP 401, so registration date and the SAM executive-compensation section were not available. The public lookup that did respond was `GET https://sam.gov/api/prod/rms/v1/entity/{uei}`. It returns legal name, city, postal code, CAGE when present, and parent path. Street addresses and officer names below are from USAspending, not from that SAM lookup. Entity pages are linked as `https://sam.gov/entity/{uei}/coreData`.

## How the amounts are read

A row from `/api/v2/subawards/` or from the subaward download is one SAM/FFATA report line. Several lines can share a subaward number. Some pairs are exact duplicates (same number, recipient, amount, and date, different report ids). Others are later modifications whose amount is not clearly a delta and not clearly a restated total. Summing every line can double-count. Where the award-detail field `subaward_count` matches a set of distinct lines and `total_subaward_amount` equals their sum, that award-detail total is cited. Where two lines are identical, the amount is cited once and the duplicate is described.

On indefinite-delivery vehicles, Award Amount is often $0 or a small minimum, while award-detail `base_and_all_options` is the ordering ceiling. Those are not treated as subawards in excess of the vehicle. Example: Chemonics IDIQ `72026818D00005` ([award](https://www.usaspending.gov/award/CONT_IDV_72026818D00005_7200)) has `total_obligation` $50,000 and `base_and_all_options` $100,000,000. Construction subawards on that vehicle sit under the ceiling. Comparing them to the $50,000 Award Amount would be a false excess.

## 1. CEPPS subawards on the Jordan elections award are $182,015,000 against a $55,966,074.33 obligation

Award `AID278A001000407`, generated id `ASST_NON_AID278A001000407_072`.

- [USAspending award](https://www.usaspending.gov/award/ASST_NON_AID278A001000407_072)
- Recipient: Consortium for Elections & Political Process Strengthening, UEI E3U6WMW4XSK7. [SAM record](https://sam.gov/entity/E3U6WMW4XSK7/coreData). Public lookup: legal name as above, Washington, DC, 20005-5962, CAGE 4Y5G7.
- Award detail, retrieved November 30, 2026: `total_obligation` $55,966,074.33, `total_outlay` $28,607.52, description “TO SUPPORT POLITICAL AND ELECTORAL REFORM IN JORDAN.”, `subaward_count` 3, `total_subaward_amount` $182,015,000.

The three subaward lines in the download, which match the three lines already stored in the committed `subawards` table:

| Subrecipient | UEI | Amount | Action date | SAM report id |
| --- | --- | ---: | --- | --- |
| International Republican Institute | V2DWM1KMJNK5 | $140,635,000.00 | 2010-09-30 | `5FA6A062-FCD1-11EF-AB59-07ECA35F602B` |
| National Democratic Institute for International Affairs (Inc.) | GN36K2UPR245 | $29,880,000.00 | 2010-09-30 | `5FA6A36E-FCD1-11EF-AB59-07ECA35F602B` |
| IFES, Inc. | WKADQBU65FC6 | $11,500,000.00 | 2012-09-30 | `5FA69D7E-FCD1-11EF-AB59-07ECA35F602B` |

Each subaward number is the prime FAIN `AID278A001000407`. Each description is “ELECTIONS AND POLITICAL PROCESS PROGRAM”. The IRI line alone is about 2.5 times the prime obligation. The three lines sum to the award-detail `total_subaward_amount`.

On the IRI line, the prime address and the subrecipient address are the same string family: prime “1225 I ST NW, STE 700”, subrecipient “1225 I ST NW STE 700”, both Washington, DC, ZIP 200055962. IRI’s public SAM record is Washington, DC, 20005-5962, CAGE 4BG04 ([SAM](https://sam.gov/entity/V2DWM1KMJNK5/coreData)). NDI’s public SAM record is Washington, DC, 20001, CAGE 49J33 ([SAM](https://sam.gov/entity/GN36K2UPR245/coreData)). IFES’s public SAM record is Washington, DC, 20036-3321, CAGE 3KEL1 ([SAM](https://sam.gov/entity/WKADQBU65FC6/coreData)). The same IRI-at-1225-I-Street pattern appears on other CEPPS awards in the download; this award is the one where the dollars exceed the obligation.

CEPPS is not a recipient in the committed awards table. These lines are in the ledger because IRI, NDI, and IFES were searched as subrecipients.

Worth checking because one reported subaward is larger than the prime obligation, the three reported subawards are 3.25 times that obligation, and the largest subrecipient is registered at the same ZIP as the prime and is written at the same street on the subaward report. Recorded outlays on the prime are $28,607.52.

Innocent explanations: CEPPS is the joint mechanism of IRI, NDI, and IFES, so pass-throughs to those three, and a shared Washington office, are how the consortium is set up. USAID leader-with-associate awards sometimes carry subaward reports for a wider program than the single FAIN’s current obligation. The $28,607.52 outlay on a $55,966,074.33 obligation means the prime financial record in USAspending is thin, so the obligation itself may be incomplete. The subaward amounts may be multi-year budgets or ceilings rather than amounts paid. Subaward numbers copied from the prime FAIN are a common reporting habit and do not, by themselves, mean three separate subawards were merged.

## 2. FHI’s EPRR contract reports $18,837,448 of subawards against $4,060,842.43 obligated, outlaid, and available

Award `72066820C00002`, generated id `CONT_AWD_72066820C00002_7200_-NONE-_-NONE-`. This award was outside the original 40-award cap for Family Health International and was pulled in this pass.

- [USAspending award](https://www.usaspending.gov/award/CONT_AWD_72066820C00002_7200_-NONE-_-NONE-)
- Recipient: Family Health International, UEI VRAASTY11EA3. [SAM](https://sam.gov/entity/VRAASTY11EA3/coreData): Durham, NC, 27701-2477, CAGE 3FJZ3.
- Award detail: description “TO OBLIGATE FUNDS FOR THE NEW EDUCATION ACTIVITY: EDUCATION FOR PEACE, RECOVERY AND RESILIENCE (EPRR)”, signed 2020-08-11. `total_obligation`, `total_outlay`, `base_exercised_options`, and `base_and_all_options` are each $4,060,842.43. `subaward_count` 6. `total_subaward_amount` $18,837,448.

The six lines, one each:

| Subrecipient | UEI | Country | Amount | Action date | Description | SAM report id |
| --- | --- | --- | ---: | --- | --- | --- |
| Stichting BRAC International | MMECJWMMGC33 | NL | $7,652,259.00 | 2021-01-26 | BRAC-EPRR ACTIVITY | `A9320780-FCB8-11EF-8E2A-E7034F2D18CD` |
| Shangqiu Xianhe Agriculture Development Co., Ltd. | JNQVLCK2WUE5 | CN | $5,025,420.00 | 2021-01-19 | NRC-EPRR ACTIVITY | `A932050A-FCB8-11EF-8E2A-E7034F2D18CD` |
| Democracy International, Inc. | MA89NCEMNBS3 | USA | $4,297,934.00 | 2020-12-28 | DI-EPRR ACTIVITY | `A931FD62-FCB8-11EF-8E2A-E7034F2D18CD` |
| Pharos Architects Ltd | JDDZY7G6U8D6 | KE | $779,630.00 | 2021-02-05 | PHAROS-EPRR ACTIVITY | `A931FFEC-FCB8-11EF-8E2A-E7034F2D18CD` |
| Salient Architects LLC | XY8XWMCHP8A3 | USA | $720,985.00 | 2021-01-15 | SALIENT-EPRR ACTIVITY | `A932026C-FCB8-11EF-8E2A-E7034F2D18CD` |
| Charlie Goldsmith Associates Limited | C737NRN7EKW4 | GB | $361,220.00 | 2021-03-05 | CGA-EPRR | `A931F8F8-FCB8-11EF-8E2A-E7034F2D18CD` |

Stichting BRAC International’s line alone is larger than the contract ceiling. Its public SAM record is ’S-Gravenhage, 2596 AL, NLD, CAGE H2G55 ([SAM](https://sam.gov/entity/MMECJWMMGC33/coreData)). Shangqiu’s public SAM record is Shangqiu, CHN ([SAM](https://sam.gov/entity/JNQVLCK2WUE5/coreData)). On the subaward row its parent name is “SHANGHAI XIANHE SUPERMARKET CO., LTD.” and the description is “NRC-EPRR ACTIVITY”. Charlie Goldsmith Associates’ parent name on its row is “LUTHERAN WORLD RELIEF INC”.

Worth checking because the reported subawards are about 4.6 times the obligation, and the obligation equals both the outlay and the all-options value, so this is not an IDV-ceiling artifact. Two of the descriptions do not name the work. One names a Chinese agriculture company and describes an “NRC” activity. One names a London firm and a Lutheran World Relief parent.

Innocent explanations: FFATA amounts on this contract may be subcontract ceilings or multi-donor budgets, while USAID funded $4,060,842.43. A later descope would leave the subaward reports in place if nobody filed a downward revision. “NRC-EPRR ACTIVITY” may be a copied description from a Norwegian Refugee Council package rather than a statement that the Chinese firm did that work. The Lutheran World Relief parent name may be a wrong parent pointer on a $361,220 line. BRAC, Democracy International, and the two architecture firms are established organizations; a short activity label is normal on a modification.

## 3. CRM Consulting, Ouagadougou, is a $49,502,622 subaward on a task order obligated at $32,582,504.16

Award `7200AA18F00014`, generated id `CONT_AWD_7200AA18F00014_7200_AIDOAAI1400006_7200`. Outside Chemonics’s original expansion cap. Pulled in this pass.

- [USAspending award](https://www.usaspending.gov/award/CONT_AWD_7200AA18F00014_7200_AIDOAAI1400006_7200)
- Prime: Chemonics International, Inc., UEI DSUSFJFR9A33. [SAM](https://sam.gov/entity/DSUSFJFR9A33/coreData): Arlington, VA, 22202-3289, CAGE 3DNC8.
- Award detail: “IGF::CL::IGF - BURKINA FASO TASK ORDER”, signed 2018-07-13. `total_obligation` $32,582,504.16. `total_outlay` $26,678,659.32. `base_exercised_options` $34,115,540. `base_and_all_options` $63,129,622. `subaward_count` 2. `total_subaward_amount` $49,569,186.09.
- Parent vehicle `AIDOAAI1400006` ([award](https://www.usaspending.gov/award/CONT_IDV_AIDOAAI1400006_7200)) says the maximum ordering limitation is $2.5 billion. Award detail `base_and_all_options` on that IDV is $2,499,950,000. The task-order ceiling, not the IDV ceiling, is the relevant cap for this line.

The large line:

- Subrecipient “CRM CONSULTING”, UEI HDBBUEUJKNU6, country BF, city Ouagadougou, address “SECTEUR 39, LOT 31PARCELLE 06, SECTION 660”.
- [SAM](https://sam.gov/entity/HDBBUEUJKNU6/coreData): legal name “CRM CONSULTING”, Ouagadougou, BFA. The public lookup returned no CAGE and no parent.
- Amount $49,502,622.00, action date 2021-10-22, subaward number `OUA-CRM-002`, description “EXTENSION OF SUBCONTRACT WITH CRM CONSULTING THROUGH JANUARY 15, 2022”.
- No highly compensated officers and no business-type string on the row.
- The other line on the task order is Miscellaneous Foreign Awardees, $66,564.00.

Worth checking because the name is generic, the description says the subcontract was extended through a date and does not say what was delivered, the line is about 1.5 times the obligated amount and about 1.9 times recorded outlays, and the public SAM record is a city with no parent. The line is under the task order’s $63,129,622 all-options value.

Innocent explanations: the $49,502,622 figure may be a subcontract ceiling through January 15, 2022, including value already counted on an earlier CRM subcontract that is not a separate row here. The word “EXTENSION” fits that reading. Chemonics may have reported the ceiling while USAID had obligated $32.6 million and outlaid $26.7 million. CRM Consulting may be a registered Burkinabe firm whose full legal name is not in the UEI record. Absence of officer names is ordinary when the FFATA officer block was left blank.

## 4. DAI’s RESPOND agreement reports $110,300,699.72 of subawards against a $78,980,821 obligation

Award `AIDGHNA000900015`, generated id `ASST_NON_AIDGHNA000900015_072`. These four lines are in the committed subaward table.

- [USAspending award](https://www.usaspending.gov/award/ASST_NON_AIDGHNA000900015_072)
- Prime: DAI Global LLC, UEI JKMEF5QVJK24. [SAM](https://sam.gov/entity/JKMEF5QVJK24/coreData): Bethesda, MD, 20814-3581, CAGE 9G431.
- Award detail: cooperative agreement, signed 2009-09-26, description beginning “THE PURPOSE OF THIS COOPERATIVE AGREEMENT IS TO IMPROVE THE CAPACITY OF COUNTRIES IN HIGH-RISK AREAS TO RESPOND TO OUTBREAKS OF EMERGENT ZOONOTIC DIS…”. `total_obligation` $78,980,821. `total_outlay` is null. `total_account_outlay` is 0. `subaward_count` 4. `total_subaward_amount` $110,300,699.72.

One line each, all action date 2009-10-01:

| Subrecipient | Subaward number | Amount |
| --- | --- | ---: |
| Regents of the University of Minnesota | 12869 | $55,461,343.27 |
| Trustees of Tufts College | 12868 | $43,706,491.45 |
| Training Resources Group, Inc. | 12871 | $7,621,974.00 |
| Ecology & Environment Inc. | 12870 | $3,510,891.00 |

The descriptions name training, veterinary “one medicine,” organizational development, and the USAID Emerging Pandemic Threats program. Minnesota plus Tufts is $99,167,834.72, already above the prime obligation.

Worth checking because four distinct subaward numbers, on one day, at the start of the agreement, add up to $31,319,878.72 more than the obligation USAspending still shows, and no outlay is recorded.

Innocent explanations: the agreement ended in 2014 (period of performance current end 2014-09-29 on the committed award row). Deobligation after closeout is common, and FFATA reports are often left at the original budget. The amounts may be consortium budgets that include non-USAID funds. University of Minnesota and Tufts were real technical leads on RESPOND, so large university subs are the shape of that program. A null outlay on a 2009 assistance award is a USAspending gap, which also means the obligation figure should be read with that gap in mind. `transaction_obligated_amount` on the award detail is -$81,788, a small net adjustment, not a $31 million deobligation by itself.

## 5. A PATH task order reports a $20,780,586.37 subaward to Chemonics against a $15,110,346.75 obligation

Award `AID623TO1000003`, generated id `CONT_AWD_AID623TO1000003_7200_AIDGHHI000700061_7200`.

- [USAspending award](https://www.usaspending.gov/award/CONT_AWD_AID623TO1000003_7200_AIDGHHI000700061_7200)
- Prime on the award detail: PATH, UEI PD3VNAABZJL7. The subaward download spells the prime “PROGRAM FOR APPROPRIATE TECHNOLOGY IN HEALTH”.
- Award detail: `total_obligation` $15,110,346.75. `base_exercised_options` and `base_and_all_options` are each $15,185,200. `total_outlay` is null. `subaward_count` 26. `total_subaward_amount` $34,426,546.79.

One of the 26 lines is Chemonics International, Inc., UEI DSUSFJFR9A33, amount $20,780,586.37, action date 2009-10-01, subaward number `AID.1365-07469-CRT`, SAM report id `B9E613F0-FCB8-11EF-8E2A-E7034F2D18CD`. The description begins “THIS TASK ORDER IS DESIGNED TO TO REDUCE THE INCIDENCE AND PREVALENCE OF HIV/AIDS…”. That single line is above both the obligation and the all-options value. The award-detail subaward total of $34,426,546.79 adds all 26 report lines and is not used here as a cash total, because those lines may include revisions.

Worth checking because a company that is itself one of the largest USAID primes is the subrecipient, for more than the prime task order’s ceiling, on a description that repeats the task order’s purpose rather than a distinct subcontract scope.

Innocent explanations: PATH and Chemonics both implement global-health supply and service programs, and a large implementer hiring another large implementer is ordinary. The 2009 line may be a ceiling that was later reduced without a revised FFATA report. The null outlay means the prime’s financial record is incomplete. The other 25 lines were not added to the $20,780,586.37 figure.

## 6. Kisumu Medical and Education Trust is reported twice at $23,444,620 on an $18,649,775 award

Award `AID615A1600011`, generated id `ASST_NON_AID615A1600011_072`. Outside FHI’s original cap. Pulled in this pass.

- [USAspending award](https://www.usaspending.gov/award/ASST_NON_AID615A1600011_072)
- Prime: Family Health International, UEI VRAASTY11EA3. Description “AFYA UZAZI - NAKURU-BARINGO PROGRAM”. `total_obligation` $18,649,775. `total_outlay` $5,089,698.19.
- Award detail also says `subaward_count` 30 and `total_subaward_amount` $58,828,282.50. That total sums report lines, including a duplicated pair and later negative lines, so it is not a cash figure.

The duplicated pair, from `POST /api/v2/subawards/`:

- Record ids 6804468 and 6804469
- Subrecipient Kisumu Medical and Education Trust, UEI L5NUCH3CC861
- Subaward number `1129.0006`
- Amount $23,444,620.00 each
- Action date 2019-06-11 each
- Description “KMET: AFYA UZAZI OUTREACH FOR INCREASED ACCESS AND UPTAKE OF LAPMS”
- [SAM](https://sam.gov/entity/L5NUCH3CC861/coreData): Kisumu, KEN, CAGE SHFN4. The download address is “TOM MBOYA ALONG KONDELE-NYAWITA BYPASS”, Kisumu. Business type on the row: nonprofit organization.

An earlier line on the same subaward number is $448,846.00 on 2018-01-26. Counting the $23,444,620 once, that line is $4,794,845 above the prime obligation. Recorded outlays are $5,089,698.19.

The same pass also returned a duplicate pair for BacBon Limited, UEI QN5XQSNTJA75, on Chemonics award `72038823CA00007` ([award](https://www.usaspending.gov/award/ASST_NON_72038823CA00007_072)): two lines of $7,548,388.00, both action date 2023-10-27, both subaward `HSEA-001`, descriptions “BACBON WILL DEVELOP LMS.” and a longer learning-management-system scope. [SAM](https://sam.gov/entity/QN5XQSNTJA75/coreData): BacBon Limited, Dhaka, 1219, BGD, CAGE SPQS6. The prime obligation is $15,159,534 and outlays are $10,218,250. Counting BacBon once, together with Michigan State University $5,492,414 and 10MS Limited $2,934,155, the distinct lines are about $0.9 million over that obligation. The duplicate itself is the cleaner fact.

Worth checking because an identical $23.4 million report was stored twice, either copy exceeds the prime obligation, and recorded outlays are far below both.

Innocent explanations: KMET is a known Kisumu health organization, and Afya Uzazi was a real Nakuru-Baringo program. The pair may be two submissions of one report. The $23,444,620 may be a multi-year subaward budget, with only part of it USAID funds, which would also fit outlays of $5.1 million if the outlay field is incomplete. Later negative lines on other subaward numbers under this award (Management Sciences for Health’s latest line is -$15,111) show that revisions exist and that “latest line” is not always the lifetime amount.

## 7. “Miscellaneous Foreign Awardees” is the named prime on an $88,846,684 Afghanistan award whose description is “USAID OVERSEAS ASSISTANCE”

Award `AID306A000800529`, generated id `ASST_NON_AID306A000800529_072`.

- [USAspending award](https://www.usaspending.gov/award/ASST_NON_AID306A000800529_072)
- Award detail recipient: Miscellaneous Foreign Awardees, UEI LN9PU5M2YZN5. [SAM](https://sam.gov/entity/LN9PU5M2YZN5/coreData): legal name “MISCELLANEOUS FOREIGN AWARDEES”, Washington, DC, 20405, CAGE 35KC0.
- The committed subaward rows call the same prime “MISCELLANEOUS FOREIGN CONTRACTORS”. The award-detail name is the one cited here.
- Award detail: cooperative agreement, signed 2008-09-29, description “USAID OVERSEAS ASSISTANCE”, `total_obligation` $88,846,684, `total_outlay` null, `subaward_count` 3, `total_subaward_amount` $91,510,115.

The three lines, from `POST /api/v2/subawards/` on November 30, 2026, each with subaward number `AID306A000800529` and description “INCREASED ELECTORAL PARTICIPATION IN AFGHANISTAN”, action date 2010-02-19:

| Subrecipient | Amount |
| --- | ---: |
| International Republican Institute | $38,073,547.00 |
| National Democratic Institute for International Affairs | $34,855,277.00 |
| International Foundation for Electoral Systems | $18,581,291.00 |

The subaward total is $2,663,431 above the obligation, about 3 percent. `transaction_obligated_amount` on the award detail is -$974,662.

A second award to the same UEI, `72030620CA00007` ([award](https://www.usaspending.gov/award/ASST_NON_72030620CA00007_072)), signed 2020-10-14, has the same description “USAID OVERSEAS ASSISTANCE”, `total_obligation` $91,513,155, `total_outlay` $81,325,426.04, and `subaward_count` 40. That is the award in finding 8.

Worth checking because the public prime is a generic registration at a Washington ZIP used for federal mail (20405), the award description does not name a program, and nearly the whole obligation is reported as subawards to IRI, NDI, and IFES.

Innocent explanations: “Miscellaneous Foreign Awardees” is the SAM registration USAID uses when a foreign recipient does not have its own UEI. The three subrecipients are the CEPPS members, and an electoral-participation program implemented by them is a known shape of USAID democracy work. The 3 percent gap is in the range of a deobligation that was not written back onto the subaward reports. The subaward search label “MISCELLANEOUS FOREIGN CONTRACTORS” can be a stale or alternate name for the same UEI rather than a second entity.

## 8. The same subaward number and the same five officer names are on Afghan Social Marketing Organization and on “Foreign Awardees (Undisclosed)”

Both lines are under Miscellaneous Foreign Awardees, UEI LN9PU5M2YZN5, on award `72030620CA00007`.

Subaward number `21-SBA-055`:

| Report | Recipient | UEI | Amount | Action date | Address on the row | SAM report id |
| --- | --- | --- | ---: | --- | --- | --- |
| First | Foreign Awardees (Undisclosed) | NN2NGPDNCK23 | $124,691.00 | 2021-03-07 | 1800 F ST NW, Washington | `564510B2-FCD1-11EF-AB59-07ECA35F602B` |
| Second | Afghan Social Marketing Organization | NE1KCF8WJEK8 | $79,206.55 | 2021-08-05 | Shirshah Mosque Street, Kabul | `BA827CEE-FCC3-11EF-9825-93915A4CF5B0` |

The five officer names on both reports are Mohammad Ebrahim Heidar, Khalid Ahmadzai, Moheb Ali Yawar, Husnia Sadaat, and Homayoun Habibi.

- [SAM, Foreign Awardees (Undisclosed)](https://sam.gov/entity/NN2NGPDNCK23/coreData): Washington, DC, 20405-0001, CAGE 3JEV3.
- [SAM, Afghan Social Marketing Organization](https://sam.gov/entity/NE1KCF8WJEK8/coreData): Kabul, AFG, CAGE SCNC9.

1800 F Street NW is the street written on the undisclosed row. The public SAM lookup for that UEI gives the city and ZIP, not the street. ASMO’s larger lines on a different award, `AID306A1500002`, are $6,229,609 (2016-10-01) and $1,094,249 (2015-10-01), subaward `15-SBA-107`, and list Moheb Ali Yawar, Mohammad Ebrahim Heidar, Khalid Ahmadzai, Homayoun Habibi, and Ahmad Murid Haidari.

On the same 2020 award, three further lines use only the undisclosed UEI and do not list officers: `21-SBA-054` $204,556.00 (2021-02-01), `22-SBA-092` $249,971.75 (2022-01-20), and `21-SBA-056` $1,616,291.00 (2024-11-12, report `56451990-FCD1-11EF-AB59-07ECA35F602B`).

Across the 22,526-row download, highly compensated officer names were compared across different subawardee UEIs. The string “NULL NULL” appears on many nonprofit rows and is not a person. Palladium International LLC (UEI DFVMS8LMNX65) and Palladium Group Holdings, LLC (UEI VUVFS6Q5MHZ7) share Farley Cleghorn and Edward Abel and the address 1331 Pennsylvania Ave NW, Suite 600, Washington, DC 20004. That pair reads as a corporate family. The ASMO / Foreign Awardees pair is the match that is not explained by a shared parent name in the file.

Worth checking because one subaward number is filed under a Kabul organization and under a Washington placeholder, with the same five officers, and a separate $1,616,291 line remains on the placeholder UEI with no officers.

Innocent explanations: an early report used the placeholder UEI and a later report named ASMO, and both stayed in USAspending. Officer names would be copied when the recipient record was corrected. The amounts are not equal ($124,691 versus $79,206.55), so they may be two draws rather than one duplicated payment. 1800 F Street and ZIP 20405 are consistent with a government placeholder address, which is the innocent account of “Foreign Awardees (Undisclosed)” as a registration, not as a private office. Chemonics officer names (James Butcher, Anna Slother, and others) also appear in the officer block, and in those rows Chemonics is the subrecipient, so those names are the subrecipient’s own officers.

## 9. The same organizations sit on both sides of the prime/sub line, including one subaward from FHI to FHI

Family Health International’s UEI VRAASTY11EA3 is the subawardee on 198 rows in the download, under 51 distinct prime name/UEI pairs. That count is rows, not a dollar total. Adding the row amounts produces a large number that mixes revisions with new money, so no sum is stated. FHI is also the prime on 270 awards in the committed extract. Internews Network (UEI MHD7RBNTAB45) and Freedom House, Inc. (UEI LAMCXMJQUMG3) each appear as the other’s subrecipient:

- Freedom House award `7200AA21LA00006` ([award](https://www.usaspending.gov/award/ASST_NON_7200AA21LA00006_072)), subaward `22-H2A003-001`, Internews Network, $6,451,006.60, action date 2022-02-03, description “HUMAN RIGHTS SUPPORT MECHANISM”, SAM report `5618C160-FCD1-11EF-AB59-07ECA35F602B`. There are more Freedom House-to-Internews lines; this is the largest single line, not a total.
- Internews award `AID117A1700001` ([award](https://www.usaspending.gov/award/ASST_NON_AID117A1700001_072)), subaward `SG-R-MD1724-2 FH`, Freedom House, $1,936,028.00, action date 2017-05-01, description “MEDIA ENABLING DEMOCRACY, INCLUSION AND ACCOUNTABILITY IN MOLDOVA”, SAM report `5F8EE198-FCD1-11EF-AB59-07ECA35F602B`.

These are different awards, seven years apart. They are not a loop of the same dollars.

The only row in the 22,526-row download whose subawardee UEI equals the prime awardee UEI is on FHI award `AID267LA1300001` ([award](https://www.usaspending.gov/award/ASST_NON_AID267LA1300001_072)):

- Prime and subrecipient UEI both VRAASTY11EA3
- Subaward `3569-021-EI-MOD5`, $117,235.00, action date 2015-07-14
- Description “EI-DESIGN OF PROJECT MIS AND WEB-BASED EMPLOYMENT MATCHING TOOLS”
- The same award has a line to Experience International Inc., subaward `3569-021`, $1,513,773.00, action date 2013-02-07, description “EI-DESIGN OF PROJECT MIS AND WEB-BASED EMPLOYMENT MATCHING TOOLS”

A second FHI UEI, HHNXTKC5P8N9, has parent path `VRAASTY11EA3.HHNXTKC5P8N9` in the public SAM lookup ([SAM](https://sam.gov/entity/HHNXTKC5P8N9/coreData), Washington, DC). On the download it is the subrecipient, for $4,008,913 across three rows, under Miscellaneous Foreign Awardees on award `AID121A1200001`, description “IMPROVING HIV/AIDS SERVICES AMONG MOST-AT-RISK POPULATIONS IN UKRAINE (RESPOND)”, address “1825 CONNECTICUT AVE NW STE 1”. The prime UEI on those rows is LN9PU5M2YZN5, not VRAASTY11EA3.

Worth checking because one registration receives subawards from dozens of other primes and also holds the primes, and one report names FHI as its own subrecipient on a scope line that matches Experience International.

Innocent explanations: FHI 360, Internews, and Freedom House are large implementers that lead some awards and join others. Mutual subawards on unrelated awards are what that market looks like. The $117,235 line’s “EI-” prefix and the identical scope sentence are consistent with a modification that was meant for Experience International and was saved under the prime’s name. The second FHI UEI is a parented registration, which is what a branch or an older registration looks like, and the prime on that Ukraine award is the foreign-awardee placeholder rather than FHI paying itself.

## 10. Large foreign subawards with short descriptions

Two different patterns showed up. They should not be read as the same kind of thing.

**Four Points of the Compass, Baghdad, $8,024,384, description “GENERAL TECHNICAL SERVICES CONSULTING”.**

Chemonics contract `AID267C1100006` ([award](https://www.usaspending.gov/award/CONT_AWD_AID267C1100006_7200_-NONE-_-NONE-)). Award detail: `total_obligation` $105,155,492.44, which equals `base_and_all_options` and `base_exercised_options`. `total_outlay` $9,040.58. `subaward_count` 5. `total_subaward_amount` $30,902,815.84. The Four Points line is $8,024,384.00, action date 2011-10-17, subaward `SUB-66`, UEI LQDXFRDT3A18, address “Q 213, ST 11, BLDG 10HARITHIYA”, Baghdad, IQ. Business types on the row: “FOR-PROFIT ORGANIZATION,WOMAN-OWNED BUSINESS”. [SAM](https://sam.gov/entity/LQDXFRDT3A18/coreData): “FOUR POINTS OF THE COMPASS FOR GENERAL TRADE AND CONTRACTING LLC”, Baghdad, IRQ, CAGE SGX92. A second line to the same UEI is $255,159.00 on 2018-05-30 under DAI vehicle `AID267H1700001`, description “PUBLIC OPINION SURVEY”.

The $8,024,384 line is under the prime obligation. The description does not say which technical services were bought. Recorded outlays on the prime are $9,040.58 against a $105 million obligation, which is a gap in the prime record.

Innocent explanations: Iraq field-support and technical-services subcontracts in 2011 often have one-line descriptions. A woman-owned business flag and a CAGE code are registration facts, not shells. The outlay gap is the same USAspending problem seen on other old awards and does not, by itself, mean the subaward was unpaid or overpaid.

**Bolloré logistics lines on the GHSC task orders, described as distribution services.**

- Chemonics HIV/AIDS task order `AIDOAATO1500007` ([award](https://www.usaspending.gov/award/CONT_AWD_AIDOAATO1500007_7200_AIDOAAI1500004_7200)). Committed Award Amount $6,723,916,684.79, description “IGF::CL::IGF - GHSC IDIQ - HIV/AIDS TO”. Subaward: Bollore Transport and Logistics Zambia Limited, UEI YM2FMAZH5QR9, $34,800,000.00, action date 2022-03-31, subaward `IQS# 1743_ZONES 1 & 2`, description “DISTRIBUTION SERVICES”, parent name “BOLLORE PARTICIPATIONS SE”, parent UEI CP8EXE7W91S8.
- Chemonics malaria task order `AIDOAATO1500009` ([award](https://www.usaspending.gov/award/CONT_AWD_AIDOAATO1500009_7200_AIDOAAI1500004_7200)). Committed Award Amount $2,990,215,080.32. Subaward: same Zambia UEI, $42,000,000.00, action date 2022-12-20, same subaward number, description “3PL DISTRIBUTION SERVICES”, parent name “BOLLORE LOGISTICS”, parent UEI F58XJB9NVKN8.
- [SAM](https://sam.gov/entity/YM2FMAZH5QR9/coreData): “BOLLORE TRANSPORT AND LOGISTICS ZAMBIA LIMITED”, Lusaka, ZMB, CAGE SFZR9, parent path beginning KXG1JLUM7L45.

Worth checking because the descriptions are under 25 characters on eight-figure foreign lines. They are not a large share of those task orders, and they do not exceed the prime Award Amount.

Innocent explanations: GHSC-PSM task orders buy commodity logistics, and “distribution services” or “3PL distribution services” is a specific enough label for a freight subcontract. The parent fields name Bolloré companies. This is the opposite of a one-line generic consulting firm with no parent.

Other large foreign lines with short descriptions, kept here so they are not lost, and not elevated above the two above:

- OCSIDA, UEI WYTFDKBQNCC5, Chissano, MOZ, CAGE SLWD2 ([SAM](https://sam.gov/entity/WYTFDKBQNCC5/coreData)), $8,966,742 on FHI award `AID656A1600010`, description “OCSIDA”.
- ANO ASI, UEI K6GMW5X3M4G5, Moscow, RUS ([SAM](https://sam.gov/entity/K6GMW5X3M4G5/coreData)), $1,868,699 on Internews award `AID118A1200001` ([award](https://www.usaspending.gov/award/ASST_NON_AID118A1200001_072)). Award-detail obligation $1,191,506, description “NEW AWARD”, `total_subaward_amount` $1,868,699. The subaward description does describe joint project work. The prime description does not. The line exceeds the obligation by $677,193.

## What the records did not show

- No subawardee UEI was blank in the 22,526-row download. “No UEI” was not an observed state for these subawards. Placeholder UEIs were observed, and they are findings 7 and 8.
- SAM registration start dates were not available. “Recently created” could not be tested. The public entity view returned 401.
- IDV Award Amounts of $0 or $50,000 produced many false “subaward exceeds prime” comparisons. Those were set aside when `base_and_all_options` covered the lines. See the Lebanon IDIQ in the amounts section.
- Officer-name matches between a prime and a sub were, in the rows inspected, the subrecipient’s own officers (Chemonics named as the subrecipient) or a corporate pair (Palladium). The cross-UEI match that remains is finding 8.
- UNICEF’s 584 previously unexpanded awards returned no subaward rows. That is an absence of reported lines, not a statement that UNICEF made no subawards outside this search.

## Retrieval

- Committed tables: `site/public/data/awards.parquet` (2,085 rows), `subawards.parquet` (11,152 rows), `subaward_fetches.parquet` (608 rows). Built with DuckDB 2.0.1, index fetched 2026-11-30 from https://www.usaid.gov/.
- Subaward list: `POST https://api.usaspending.gov/api/v2/subawards/` on November 30, 2026, for the 1,477 unexpanded `generated_internal_id` values.
- Subaward download: `POST https://api.usaspending.gov/api/v2/download/awards/`, spending level `subawards`, assistance and procurement award-type groups, time period 2007-10-01 through 2026-09-30. 22,526 data rows.
- Award detail: `GET https://api.usaspending.gov/api/v2/awards/{generated_unique_award_id}/` on November 30, 2026, for each award cited above.
- SAM: `GET https://sam.gov/api/prod/rms/v1/entity/{uei}` on November 30, 2026. Detailed entity registration was not retrieved.
