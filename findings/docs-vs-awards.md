# What the documents say and what the award records show

Anomalies worth checking. Each item below is a difference between a sentence or a row in the November 24, 2026 USAID Files release and a USAspending award record. None of these items is a finding of wrongdoing. The ordinary explanations are listed with the facts: incremental funding, a ceiling or a total estimated cost written down before later modifications, a sensitive-recipient mask, a subaward that was never reported, money from a company or from another government, and a worksheet that captured one moment in a multi-year award.

Figures were read from the USAspending API on November 30, 2026. A "running total" is the sum of `federal_action_obligation` in action-date order. For every award in this note, that sum equals the award's `total_obligation`. The committed Parquet in `site/public/data/` is the pipeline's USAID extract for October 1, 2007 through September 30, 2026, limited to recipients whose names matched the files. Where that extract already contained an award, its Award Amount matched the API total (MediaCAMP, the Media Program in Armenia, GIIP, MEDIA-M, the Chad civil-society award). Masked recipients, IREX's legal name, the Notre Dame award, the State Department award, and the two Analytical Services IV vehicles are not in that extract under those names. Those records were read from the API directly.

Page numbers are PDF pages. Quotes were checked against the files on usaid.gov. Image-only slides were read from the rendered page. This note does not reconstruct black boxes or incomplete email addresses. The three webinar videos are not transcribed.

The activity sheet has no cover date, so a printed "funding amount" can be an earlier increment, a planned total, or a ceiling. Several of its rows are marked "(SBU)". The program review is dated August 2023 on its cover.

## 1. Media Program in Ukraine: the sheet names Internews and $75 million; the award page names Miscellaneous Foreign Awardees, and the obligation later reached $95,125,000

**Anomaly worth checking.** The documents name an implementer and two different dollar figures. The public recipient field uses a mask, and the obligation moved through both printed figures and then past them.

The Disinformation Activity Data Sheet, page 97, lists award `72012118CA00001`, "(SBU) Media Program in Ukraine," dates 10/2018–10/2026, funding amount $75 million, implementing partner "Internews," and this sentence: "At least 50% of the $35 million total will be sub-granted to Ukrainian organizations."

[Disinformation Activity Data Sheet](https://www.usaid.gov/files/disinformation-activity-data-sheet-b61218963f8b.pdf), page 97.

The August 2023 program review, page 70, lists the same activity with implementer "Internews Network," period "2018-2023, extended to September 2025," and budget "Initially $35 million; extended by $40 million."

[DRG-KER II Program Review of Information Integrity and Resilience Activities](https://www.usaid.gov/files/drg-ker-ii-mdm-program-review-n088-final-14aug2023-dwj-edits-on-trust-and-safety-3-redacted-75677cd163f4.pdf), pages 1 and 70.

[USAspending: ASST_NON_72012118CA00001_072](https://www.usaspending.gov/award/ASST_NON_72012118CA00001_072). Recipient: Miscellaneous Foreign Awardees. Period October 1, 2018–September 30, 2026. Current obligation $95,125,000. The award-detail description field reads "OVERSEAS ASSISTANCE." Transaction descriptions read "THE MEDIA PROGRAM IN UKRAINE" from the March 11, 2022 modification onward. Reported subawards: 129, totaling $31,145,780.54. Three of those lines name Internews Ukraine or Internews - Ukraine, on January 1, 2019 ($1,797,263.44), May 1, 2019 ($34,812), and May 15, 2023 ($2,395,645.40), together $4,227,720.84.

Running obligation:

| Action date | Running total |
| --- | ---: |
| 2018-08-15 | $3,600,000 |
| 2021-04-21 | $26,100,000 |
| 2022-04-19 | $34,000,000 |
| 2023-06-02 | $56,000,000 |
| 2024-01-25 | $75,000,000 |
| 2025-01-10 | $95,125,000 |

During the August 2023 review the obligation was $56,000,000, the level set on June 2, 2023. The review's "$35 million" plus "$40 million" equals $75 million. The obligation reached $75,000,000 on January 25, 2024. It reached $95,125,000 on January 10, 2025. The April 19, 2022 total was $34,000,000. The review's current end date of September 2025 is a year earlier than the award's current end date of September 30, 2026. The sheet's October 2026 end is the same month as the award record.

Half of $35 million is $17.5 million. The reported subaward total, $31,145,780.54, is larger than that. The sentence on the sheet is consistent with the reported subaward sum. The Internews-named lines are a small share of that sum.

A nested memo dated February 14, 2022, inside the February 22, 2022 information memo, says "USAID/Ukraine's media-related programs total $60 million." That sentence is a category total. On April 21, 2021 the Media Program obligation had reached $26,100,000, and it was still $26,100,000 on the date of that memo. The memo does not itemize the $60 million.

[Information Memo: USAID’s Response to Disinformation Across Bureaus](https://www.usaid.gov/files/3a-im-on-usaids-response-to-disinformation-across-bureaus-february-22-2022-7d2255cb4195.pdf), page 17.

**Innocent explanations.** Assistance awards are funded in increments, so a worksheet can freeze an intermediate total or a planned total. $75 million was the obligation for most of 2024. The "(SBU)" label is a reason a recipient would be posted as Miscellaneous Foreign Awardees while the mission still named Internews in an internal sheet. Internews Network has many other USAID awards in the committed extract, so the gap is the name on this award, and the extract is not a record of Internews having no USAID funding. Subaward reporting has thresholds, and a foreign implementer can pass money onward without a USAspending subaward line. The $35 million in the sub-grant sentence can be the original design amount, which sat next to a $34 million obligation in April 2022, while later modifications added funds that the sentence does not describe.

## 2. The Media Activity in Belarus: documents name Freedom House and Internews and a cost near $15 million; the obligation peaked at $11,355,000, and the subaward count is zero

**Anomaly worth checking.** The briefing's total estimated cost and the sheet's funding amount both sit above every obligation on the award, and the organizations named in the documents do not appear as the recipient or as subrecipients.

The activity sheet, page 11, lists award `72011319LA00002`, "(SBU) The Media Activity," dates 9/2019–9/2026, funding amount $15 million, implementing partner "Freedom House/ Internews."

[Disinformation Activity Data Sheet](https://www.usaid.gov/files/disinformation-activity-data-sheet-b61218963f8b.pdf), page 11.

The September 8, 2023 briefing, page 9, gives the same activity a project period of 10/01/2019–09/30/2026, "Total Estimated Cost: $14,996,730," and implementer "Freedom House/ Internews." Page 1 says the roundtable includes "Internews, and two of its local independent media partners: Press Club Belarus, Zerkalo, and Nasha Niva."

[2023.09.08. AtA Belarusian orgs and American tech companies](https://www.usaid.gov/files/2023-09-08-ata-belarusian-orgs-and-american-tech-companies-579e2d5dfdb3.pdf), pages 1 and 9.

[USAspending: ASST_NON_72011319LA00002_072](https://www.usaspending.gov/award/ASST_NON_72011319LA00002_072). Recipient: Miscellaneous Foreign Awardees. Period October 1, 2019–September 30, 2026. Current obligation $11,355,000. Subaward count 0. The awarding agency's office name is USAID/MOLDOVA. The funding agency's office name is USAID/BELARUS. The award-detail description reads "OVERSEAS ASSISTANCE." Transaction descriptions read "THE MEDIA ACTIVITY IN BELARUS" from August 26, 2021 onward.

Running obligation:

| Action date | Running total |
| --- | ---: |
| 2019-09-20 | $500,000 |
| 2022-04-04 | $4,996,730 |
| 2022-08-18 | $6,685,000 |
| 2023-10-25 | $7,935,000 |
| 2024-07-08 | $11,355,000 |

The April 4, 2022 total is exactly $10,000,000 below the briefing's total estimated cost. On September 8, 2023, the date of the briefing, the obligation was $6,685,000. It stayed there until October 25, 2023. The final obligation, $11,355,000, is below both the $14,996,730 total estimated cost and the sheet's $15 million. Freedom House, Internews, Press Club Belarus, Zerkalo, and Nasha Niva do not appear as subrecipients, because the subaward count is zero.

**Innocent explanations.** A total estimated cost is an estimate, and obligations can remain below it for the life of an award. The sheet's $15 million is the same round number as that estimate. The "(SBU)" marking and a Belarus program are reasons to mask the recipient and to omit subrecipient names. A neighboring mission office, here USAID/Moldova as the awarding office, is a normal way to administer a program whose funding office is USAID/Belarus. Freedom House and Internews have other USAID awards in the committed extract. Local partners named in a briefing can be paid by the implementer without a USAspending subaward row.

## 3. Transformation Communications Activity: documents name Chemonics and about $24–$24.7 million; the recipient is Domestic Awardees (Undisclosed), and the obligation is now $40,147,622.70

**Anomaly worth checking.** The partner and the early dollar figures are in the documents. The public recipient is a mask, and the obligation passed the printed figures in 2024. The current end date is a year later than the date in both documents.

The September 2021 fact sheet embedded in the February 22, 2022 memo, page 32, says "IMPLEMENTING PARTNER: CHEMONICS INTERNATIONAL," "DURATION: JULY 2020 – JUNE 2025," and "TOTAL PROJECTED INVESTMENT: $24,000,000."

[Information Memo: USAID’s Response to Disinformation Across Bureaus](https://www.usaid.gov/files/3a-im-on-usaids-response-to-disinformation-across-bureaus-february-22-2022-7d2255cb4195.pdf), pages 31–32.

The activity sheet, page 95, lists award `72012120C00003`, "(SBU) Transformation Communications Activity," dates 7/2020–6/2025, funding amount $24.7 million, implementing partner "Chemonics," primary activity type "Alternative narratives."

[Disinformation Activity Data Sheet](https://www.usaid.gov/files/disinformation-activity-data-sheet-b61218963f8b.pdf), page 95.

[USAspending: CONT_AWD_72012120C00003_7200_-NONE-_-NONE-](https://www.usaspending.gov/award/CONT_AWD_72012120C00003_7200_-NONE-_-NONE-). Recipient: Domestic Awardees (Undisclosed). Period July 1, 2020–June 30, 2026. Current obligation $40,147,622.70. One reported subaward, $234,309.25. The award-detail description reads "OVERSEAS CONTRACT." The May 5, 2022 transaction description reads "TO PROVIDE INCREMENTAL FUNDING FOR TCA IN THE AMOUNT OF $5 MLN." Transaction descriptions read "TRANSFORMATION COMMUNICATIONS ACTIVITY" from February 27, 2023 onward.

Running obligation:

| Action date | Running total |
| --- | ---: |
| 2020-07-01 | $5,000,000.00 |
| 2021-07-07 | $10,047,622.70 |
| 2021-12-06 | $10,647,622.70 |
| 2022-05-05 | $15,647,622.70 |
| 2023-02-27 | $23,647,622.70 |
| 2023-12-15 | $37,147,622.70 |
| 2024-08-06 | $40,147,622.70 |

In September 2021, when the fact sheet projected $24,000,000, the obligation was $10,047,622.70. On February 22, 2022 it was $10,647,622.70. The February 27, 2023 modification brought it to $23,647,622.70, near the fact sheet's $24 million and the activity sheet's $24.7 million. Two later modifications, December 15, 2023 and August 6, 2024, brought it to $40,147,622.70. The record's end date is June 30, 2026. Both documents say June 2025.

Chemonics International has hundreds of other USAID awards in the committed extract. This contract's public recipient name is Domestic Awardees (Undisclosed).

**Innocent explanations.** "Total projected investment" and a worksheet "funding amount" can both be an intermediate plan. The obligation did pass near $24 million in February 2023 and then kept growing, which is what incremental funding looks like. The "(SBU)" label fits a domestic-awardee mask on a Ukraine communications contract. Extending the period of performance past the date printed on an undated sheet, or on a September 2021 fact sheet, is an ordinary modification. The single reported subaward can be the only subaward above the reporting threshold.

## 4. STAIR: the sheet names OCCRP as sub-prime and $20 million through September 2027; the award is masked, obligated at $15,050,000, ends February 24, 2025, and has no subawards

**Anomaly worth checking.** The investigative-journalism purpose lines up. The organization, the amount, the end date, and the subaward list do not.

The activity sheet, page 103, lists award `7200AA22CA00009`, "Strengthening Transparency and Accountability through Investigative Reporting," dates 9/2022–9/2027, funding amount $20 million, implementing partner "Organized Crime and Corruption Reporting Project (sub-prime)."

[Disinformation Activity Data Sheet](https://www.usaid.gov/files/disinformation-activity-data-sheet-b61218963f8b.pdf), page 103.

[USAspending: ASST_NON_7200AA22CA00009_072](https://www.usaspending.gov/award/ASST_NON_7200AA22CA00009_072). Recipient: Miscellaneous Foreign Awardees. Signed September 8, 2022. Period September 9, 2022–February 24, 2025. Current obligation $15,050,000. Subaward count 0. The description begins "TO SUPPORT THE ROLE OF INVESTIGATIVE JOURNALISM IN PROMOTING GREATER GOVERNMENT ACCOUNTABILITY AND TRANSPARENCY IN EUROPE AND EURASIA." It does not name OCCRP.

Running obligation: $5,950,000 on September 8, 2022; $13,650,000 on September 22, 2023; $14,850,000 on September 26, 2024; $15,050,000 on January 18, 2025. A May 15, 2025 modification is $0.

**Innocent explanations.** The parent award can be masked, with OCCRP as an implementer whose name is withheld, which is what "(sub-prime)" on an internal sheet and a zero public subaward list can mean together. The $20 million can be the designed total, with $15,050,000 actually obligated before the award ended. An early close, February 2025 against a sheet that says September 2027, can be a descoping, a transfer, or a worksheet that recorded the original plan. A subaward search returns only what was reported.

## 5. Georgia Information Integrity Program: the review and the sheet say Zinc and $7.5 million; in August 2023 the obligation was $5,156,767, and the award has no subawards

**Anomaly worth checking.** The purpose, the recipient, and the dates match a real Zinc award. The August 2023 dollar figure matches a later modification. The consortium language has no corresponding subrecipient rows. A separate State Department award to the same company is not mentioned on those pages.

The activity sheet, page 34, leaves the award number blank and lists "Georgia Information Integrity Program (GIIP)," dates 9/2020–9/2025, funding amount $7.5 million, implementing partner "Zinc." The objective says the program "will manage a consortium of domestic and international experts."

[Disinformation Activity Data Sheet](https://www.usaid.gov/files/disinformation-activity-data-sheet-b61218963f8b.pdf), page 34.

The August 2023 review, page 77, lists implementer "Zinc Network," period "2021 to present (ongoing)," budget "$7,500,000." The same page says: "In conjunction with local civil society organizations, the IP for this project has planned and executed social media and other messaging campaigns."

[DRG-KER II Program Review](https://www.usaid.gov/files/drg-ker-ii-mdm-program-review-n088-final-14aug2023-dwj-edits-on-trust-and-safety-3-redacted-75677cd163f4.pdf), page 77.

The matching award is `72011420CA00002`. The sheet does not print that number. The match is the recipient, the dates, and the description.

[USAspending: ASST_NON_72011420CA00002_072](https://www.usaspending.gov/award/ASST_NON_72011420CA00002_072). Recipient: Zinc Network Limited. Period September 22, 2020–September 21, 2025. Current obligation $9,318,530. Subaward count 0. Description: "THE GOAL OF THE GEORGIA INFORMATION INTEGRITY PROGRAM IS TO ENHANCE GEORGIAN EFFORTS TO ADVANCE THE INTEGRITY OF THE INFORMATION SPACE AND BUILD SOCIETAL RESILIENCE IN THE FACE OF DISINFORMATION AND PROPAGANDA CAMPAIGNS."

Running obligation:

| Action date | Running total |
| --- | ---: |
| 2020-09-22 | $2,600,000 |
| 2022-07-12 | $4,600,000 |
| 2023-08-02 | $5,156,767 |
| 2023-09-12 | $5,539,267 |
| 2024-06-21 | $7,539,267 |
| 2025-01-03 | $9,318,530 |

The review is dated August 2023. On August 2, 2023 the obligation became $5,156,767. It reached $7,539,267 on June 21, 2024. The review's period starts in 2021. The award started on September 22, 2020. The sheet's September 2020–September 2025 dates match the award.

Zinc Network also holds a Department of State award, `SGECPD18CA0041`, signed September 28, 2018, obligation $300,000, period October 1, 2018–May 31, 2019. The awarding agency is the Department of State. The office name is empty. CFDA 19.040 is "Public Diplomacy Programs," and the catalog text names the Office of the Under Secretary for Public Diplomacy and Public Affairs. The description reads "TARGETED MESSAGES FOR POPULATIONS REALING FROM MARGINALIZAITON, ETHNO-RELIGOIUS IDENTITY AND RELIGIOUS FREEDOM," including those spellings. The GIIP pages cited above do not mention this award or this amount.

[USAspending: ASST_NON_SGECPD18CA0041_019](https://www.usaspending.gov/award/ASST_NON_SGECPD18CA0041_019).

Zinc does appear as a subrecipient on other USAID awards in the committed subaward table:

- $2,151,976 on December 2, 2021, under East-West Management Institute award `72011421CA00003`. [Award](https://www.usaspending.gov/award/ASST_NON_72011421CA00003_072). That prime's current obligation is $13,927,035.
- $1,294,079.40 on September 2, 2022, subaward id `FY21-UNITY-ZINC-01`, under prime award `72012120CA00002`. The award page names Miscellaneous Foreign Awardees and shows obligation $53,286,483. The committed subaward row labels the prime "Miscellaneous Foreign Contractors." [Award](https://www.usaspending.gov/award/ASST_NON_72012120CA00002_072).
- $396,613.21 on June 1, 2023, under Internews Network award `72011123CA00007`, description beginning "STRENGTHEN THE INTEGRITY OF THE INFORMATION SPACE IN ARMENIA." [Award](https://www.usaspending.gov/award/ASST_NON_72011123CA00007_072).
- $273,067 on October 25, 2022, subaward id `FY23-MP-ZINC-01`, under the IREX Georgia media award in finding 7. [Award](https://www.usaspending.gov/award/ASST_NON_72011422CA00004_072).

Smaller Zinc subawards are also on file under Management Systems International, Dexis Interactive, and Cloudburst Consulting Group.

A November 22, 2022 staff chat says the writer will invite a colleague "to a presentation with Zinc" that will "update on the Open Information Partnership," and "I hope FCDO continues to support it."

[Staff Chat Log](https://www.usaid.gov/files/chatlog-smaguire-suabbott-20221122-4195e247458f.pdf), page 1.

**Innocent explanations.** $7.5 million can be the cooperative-agreement ceiling. The obligation crossed that neighborhood in June 2024 and finished at $9,318,530, so both the sheet and the later mods can be true at different dates. The August 2023 review printing $7,500,000 while the books showed $5,156,767 can mean the reviewer copied the agreement amount rather than the amount obligated that month. A "consortium" and campaigns run "in conjunction with" local organizations can be implemented through contracts below the subaward reporting threshold, through staff, or through partners who were paid and not reported. The 2018 State award is a different agency, a different year, and a public-diplomacy CFDA; an internal USAID program review of GIIP would not have to cite it. The Open Information Partnership sentence describes FCDO support, which is United Kingdom funding and would not appear on USAspending. The blank award number on the sheet can be an unfinished cell. The review's "2021" start can be the first full year of implementation after a September 2020 award.

## 6. Global Disinformation Index: the files describe an ad-exclusion list, a platform pilot, and redirected ad revenue; USAspending shows no matching prime or subaward

**Anomaly worth checking.** The documents describe a specific intervention and name ad-tech companies. The federal award search for GDI, and for two of the ad-tech names, returned no rows. USAID money to Oracle in the committed extract is database licensing.

The August 2022 concept note, page 1, says the "GDI Dynamic Exclusion List" of "2500+ worst offending disinformation sites" "is currently embedded in the systems of thirteen global ad tech companies, including IAS, Peer39 and Oracle," and that subscribers "block these domains from their online bidding systems and divert clients' ad spend away from disinforming content." Page 3 proposes a "USAID / Platform Intervention Pilot" using "growing relationships with the large online platforms, including Alphabet and Meta." Page 4 lists three actions: "Defund," "Downrank," and "Deplatform."

[GDI Concept Note for USAID](https://www.usaid.gov/files/gdi-usaid-concept-note-august-2022-293a61098fd0.pdf), pages 1, 3, and 4.

The GDI slide deck, page 14, says: "Along with our partners, we've redirected nearly $100M worth of ad revenue away from disinformation and toward quality journalism." The partner logos on that page include Oracle Data Cloud, MediaMath, Omnicom Media Group, Microsoft, IAS Integral Ad Science, Twitch, and CafeMedia. Page 12 says "We are not for profit and diversely funded, with no funder contributing greater than 33%," and under "Select philanthropic funders" shows logos for the National Endowment for Democracy, a mark that reads "GEC," Luminate, Open Society Foundations, the Charles Koch Institute, the Knight Foundation, Craig Newmark Philanthropies, and the Foreign, Commonwealth & Development Office. The slide does not spell out "GEC."

[GDI - D Rogers - USAID](https://www.usaid.gov/files/gdi-d-rogers-usaid-1ea6d0865e8a.pdf), pages 12 and 14. Those two pages are images; the sentences and logos were read from the rendered PDF.

The call for country partners says, in its proposed-budget section: "A research honorarium of approximately USD20,000, plus additional funds for incidental costs, will be provided to each" partner.

[GDI Call for Country Partners: Media Market Reports](https://www.usaid.gov/files/gdi-call-for-country-partners-media-market-reports-23-redacted-b35de7477abf.pdf). The filename says the file is redacted. This note does not fill anything in.

On November 30, 2026, USAspending prime-award searches for grants under the recipient names "GLOBAL DISINFORMATION INDEX" and "DISINFORMATION INDEX," and subaward searches under those names, returned no rows for October 1, 2007 through September 30, 2026. Grant and contract searches, and subaward searches, for IAS and for Peer39 also returned no rows. The committed USAID extract, which only keeps recipients matched from the files, has no GDI award. The README records the same name-rule gap for Global Disinformation Index.

Oracle's USAID awards in that extract are software. The two largest are Oracle America, `AIDIRMM0800003`, $1,218,807.35, start January 10, 2008, description "MAINTENANCE RENEWAL SUPPORT" ([award](https://www.usaspending.gov/award/CONT_AWD_AIDIRMM0800003_7200_GS35F0009T_4730)), and Oracle Corporation, `AIDCIOO1100004`, $430,885.43, start December 20, 2010, description "ORACLE LICENSES" ([award](https://www.usaspending.gov/award/CONT_AWD_AIDCIOO1100004_7200_-NONE-_-NONE-)). Smaller rows are database support, a renewal, a workshop, and a training seat. None of those descriptions mentions GDI or an exclusion list.

**Innocent explanations.** A concept note is a proposal. The pilot, the honorarium, and the exclusion-list work can have gone unfunded by USAID, or funded under a masked prime, or funded by the philanthropies and the FCDO named on the slide. Any of those would produce zero rows under GDI's own name. Ad-tech companies "embedding" a list are described as commercial subscribers diverting private ad spend. That relationship is not a federal obligation, and the $100 million sentence is about ad revenue, not an appropriation. Oracle can sell USAID database licenses and, separately, subscribe to a private exclusion list. The "GEC" logo is an acronym on a slide. A November 7, 2022 USAID memo uses "Global Engagement Center" for a State Department office, and this note does not treat the logo and that office as the same entity. The honorarium is a payment the call says GDI would make to a research partner.

The November 7, 2022 memo also says exact dollar comparisons are hard, and then gives one datapoint: "according to a EUR/ACE and GEC analysis, in 2021 approximately $358 million were invested in media, civil society and MDM efforts, with USAID and State providing 72% and 28% respectively in E&E." It says State "primarily invests its limited resources in analytics through the Global Engagement Center and media literacy programming through DRL." That sentence is the memo's account of someone else's analysis. This note does not try to rebuild $358 million from the USAID award table.

[MDM Response to February 2022 Disinformation Memo](https://www.usaid.gov/files/fbs-5i-mdm-response-to-feb-2022-disinfo-im-november-7-2022-eebcf5c11771.pdf), page 2.

## 7. Other worksheet amounts that match an intermediate total, a later total, or a different ceiling

**Anomaly worth checking, as a set.** The activity sheet is a point-in-time worksheet. Several rows match a running total that was true for a while. Others stay above the obligation for the life of the award. One row matches exactly, which is the control. IREX is missing from the committed money totals because the pipeline's recipient pattern is `^IREX$` and the legal name on these awards is International Research and Exchanges Board Inc. The IREX rows below were read from the API.

[Disinformation Activity Data Sheet](https://www.usaid.gov/files/disinformation-activity-data-sheet-b61218963f8b.pdf).

| Sheet page | What the sheet says | What the award record shows |
| --- | --- | --- |
| 23 | MediaCAMP, `72011518CA00001`, Internews, 10/1/2018–9/30/2023, 15,000,000 | Internews Network, $15,000,000, October 1, 2018–September 30, 2023. Exact match. [Award](https://www.usaspending.gov/award/ASST_NON_72011518CA00001_072). |
| 106 | VIBE, `7200AA19CA00036`, IREX, 9/2019–9/2024, $1.465 million | IREX, obligation exactly $1,465,000 from September 25, 2023 until September 24, 2024, then $2,040,000 on January 3, 2025. Period September 30, 2019–September 26, 2026. Subaward count 0. [Award](https://www.usaspending.gov/award/ASST_NON_7200AA19CA00036_072). |
| 72 | YouThink, `72016521CA00003`, IREX, May 5, 2021–May 4, 2026, $4.4 million | IREX. Dates match: May 5, 2021–May 4, 2026. Obligation $4,415,624 from June 24, 2024, then $5,457,799 from September 25, 2024. Twelve subawards, $2,612,986. [Award](https://www.usaspending.gov/award/ASST_NON_72016521CA00003_072). |
| 10 | `(SBU)` Media and Journalism Activity, `72011221CA00001`, IREX, July 2021–July 2025, $3.5 million | IREX, obligation $2,825,000 from September 6, 2023, including a $0 modification on June 24, 2024. Period July 19, 2021–July 18, 2024. The $3.5 million figure is above every obligation on the award. [Award](https://www.usaspending.gov/award/ASST_NON_72011221CA00001_072). |
| 36 | `7200AA18CA00059`, "Notre Dame University (Prime)," subs "IREX, Moonshot CVE, GeoPoll," 9/27/2018–9/26/2022, funding amount 1,792,898 | University of Notre Dame du Lac. Obligation was exactly $1,792,898 from August 13, 2020 until July 26, 2021, then $2,542,898, then $4,792,898 on September 29, 2022. Current end date September 30, 2025. Three subawards totaling $2,739,471: Moonshot CVE Ltd $1,868,132 (December 12, 2018); IREX $734,001 (November 15, 2018); Mobile Accord, Inc. $137,338 (November 26, 2018). The Mobile Accord subaward numbers end in `GP`. [Award](https://www.usaspending.gov/award/ASST_NON_7200AA18CA00059_072). |
| 7 | Award number "TBD," The Media Program in Armenia, Internews, Winter 2023–Winter 2028, $15 million. Purpose: strengthen the integrity of the information space in Armenia | `72011123CA00007`, Internews Network, signed March 7, 2023, period March 15, 2023–March 14, 2028, obligation $7,478,157. Description begins "THE MEDIA PROGRAM IN ARMENIA" and "STRENGTHEN THE INTEGRITY OF THE INFORMATION SPACE IN ARMENIA." The sheet's number was still TBD. [Award](https://www.usaspending.gov/award/ASST_NON_72011123CA00007_072). |
| 33 | Award number blank, Strengthening Media and Information Actors in Georgia, IREX, 9/2022–9/2027, $10 million. Goal: strengthen the quality of media and information in Georgia | `72011422CA00004`, IREX, signed July 28, 2022, period August 5, 2022–August 4, 2027, obligation $6,420,737. Description: "THE PURPOSE OF THE USAID MEDIA PROGRAM IS TO STRENGTHEN THE QUALITY OF MEDIA AND INFORMATION IN GEORGIA." The link is the description, the recipient, and the dates. The sheet does not print the award number. Thirteen subawards totaling $1,250,826.63, including Zinc Network Limited at $273,067. [Award](https://www.usaspending.gov/award/ASST_NON_72011422CA00004_072). |
| 52 | MEDIA-M, `AID-117-A-17-00001`, Internews, 4/2017–9/2023, "cost and time extension underway," $8.3 million | Internews Network, current obligation $11,098,178, end date September 30, 2026. The obligation was $8,598,178 from May 3, 2023 and $11,098,178 from December 21, 2023. The sheet's own note says an extension was underway. [Award](https://www.usaspending.gov/award/ASST_NON_AID117A1700001_072). |
| 104 | `(SBU)` Strengthening Eurasian News, `7200AA18CA00005`, Free Press Unlimited, 3/2018–3/2024, $7.5 million | Miscellaneous Foreign Awardees, description "STRENGTHENING EURASIAN NEWS," obligation $7,477,250 from May 19, 2023 until September 20, 2023, then $10,227,250 from September 27, 2024. Period March 5, 2018–December 31, 2025. Subaward count 0, so Free Press Unlimited is not a reported subrecipient. [Award](https://www.usaspending.gov/award/ASST_NON_7200AA18CA00005_072). |
| 28 | Chad Civil Society Strengthening Activity, `72068519LA00006`, FHI 360, 2019–2023, "$8,514,730 (ceiling)" | Family Health International, current obligation $12,514,730, which is exactly $4,000,000 above the printed ceiling. End date May 31, 2025. The sheet's own activity text is civil society, and the row is included because the ceiling-versus-obligation gap appears on an award outside the media programs. [Award](https://www.usaspending.gov/award/ASST_NON_72068519LA00006_072). |

**Innocent explanations.** Incremental funding makes a printed amount true on one date and stale on the next. VIBE's $1.465 million and Notre Dame's $1,792,898 were exact obligations for a stretch of the award. YouThink's $4.4 million is within $16,000 of the June 2024 total. SEN's $7.5 million is within $23,000 of the May–September 2023 total. Azerbaijan's $3.5 million and the Georgia IREX row's $10 million and Armenia's $15 million can be designed totals that obligations had not reached when the API was read. Armenia's "TBD" means the row was written before award. A blank award number with a matching description is a worksheet gap, and the description match is the reason the Georgia IREX and GIIP rows are paired with those awards. "GeoPoll" on the sheet and "Mobile Accord, Inc." on the subaward, with subaward numbers ending in `GP`, can be a trade name and a legal name. The Chad row shows a labeled ceiling that the later obligation exceeded by a round $4 million, which is the same shape as several of the media rows. IREX's absence from the explorer's money totals is the `^IREX$` name rule, and the legal-name awards exist.

## 8. Trusted-flagger emails name Internews monitors in about 20 countries and do not name the local groups

**Anomaly worth checking.** The correspondence describes a content-flagging role and a list of local partners. The list is not in the email, so those organizations cannot be looked up as subrecipients from this document.

On August 17, 2022 an Internews message says Internews has "social media monitors already operating in about 20 countries," that a requested non-disclosure agreement had made YouTube Trusted Flagger membership "untenable," and: "Sending over a list of potential partners' contacts is not something we would be prepared to do at this stage." It also says Internews would "consider recommending participation to a range of our partners" if YouTube met expectations. On August 18, 2022 the USAID reply says: "Our contacts at YouTube said that if there are local groups that would be recommended to serve as 'Trusted Flaggers' that we should send over a list of potential organizations for consideration."

[Re: YouTube Trusted Flagger Program](https://www.usaid.gov/files/re-youtube-trusted-flagger-program-bb06619dab57.pdf), pages 1 and 2.

A related out-brief describes trusted flaggers as groups that assist YouTube's content moderation.

[Re: out brief and next steps from our meeting with YT](https://www.usaid.gov/files/re-out-brief-and-next-steps-from-our-meeting-with-yt-eedc4415d9d9.pdf), page 2.

Internews Network is a large USAID recipient in the committed extract (MediaCAMP at $15,000,000 is one of those awards, and it matches the sheet exactly). Zinc Network is an Internews subrecipient on the Armenia award in finding 5, for work the subaward description ties to the integrity of the information space. The Global Disinformation Index is not a subrecipient in the searches in finding 6. The trusted-flagger email does not name the local monitors, and this note does not infer their names.

**Innocent explanations.** Trusted Flagger status is a platform program. Membership, an NDA, and a contact list are not federal obligations, so their absence from USAspending is expected. Internews declining to send contacts "at this stage" means the document never identifies the monitors, which is why they are absent from a subrecipient check that starts from this email. Those groups can still be Internews subrecipients under ordinary media-development awards, reported under program descriptions that do not say "flagger." A subaward description search in the committed extract did not contain the word "flagger."

## 9. Google, Facebook, and Microsoft sums in the files are private money or a meeting; the USAID awards to those companies are small purchases and IT contracts

**Anomaly worth checking.** The documents attach multi-million-dollar figures and a strategic partnership to Google, Facebook, and Microsoft. The USAID award records for those legal names are procurement of a different kind, or are absent.

Talking points for Google and YouTube, page 1, refer to "this week's statement announcing $10 million in new funding–bringing you to $45 million–and providing details on your work with the IRC through United For Ukraine." The "you" is Google.

[Talking Points and Asks for Google and YouTube](https://www.usaid.gov/files/talking-points-and-asks-for-google-and-youtube-e0c2dabe86a6.pdf), page 1.

A June 15, 2021 Facebook email in the release says "Facebook and Merck are contributing $40M" to the Alliance for Advancing Health Online, "focused on advancing public understanding of how social media and behavioral sciences can be leveraged to improve the health of communities around the world."

[Re: Alliance for Advancing Health Online 20210615](https://www.usaid.gov/files/re-alliance-for-advancing-health-online-20210615-987ba8bd54fd.pdf), page 1. That page is an image; the sentence is the release text extracted for this file.

A COVID-19 concept note says "Facebook has given more than $30 million in ad credits to help governments, NGOs, and other organizations reach people with COVID-19 vaccine informat[ion]."

[COVID-19 PSE Concept Note](https://www.usaid.gov/files/covid-19-pse-concept-note-vaccine-information-community-engagement-through-facebook-whatsapp-943206f4b643.pdf), page 1 of the text layer.

A draft partnership note describes USAID identifying local partners for CrowdTangle, for ad credits, and for Facebook partnership programs on "hate speech, violent extremism, dis/misinformation," and COVID-19. It states no obligation amount.

[DRAFT - Partnership Language for Facebook](https://www.usaid.gov/files/draft-partnership-language-for-facebook-2b6881425e60.pdf), pages 1–2.

The December 16, 2021 readout says Administrator Power met Microsoft's president and vice chair "to discuss how USAID and Microsoft can better collaborate" on vaccination distribution, disaster relief, migration, corruption, economic growth, and Summit for Democracy commitments. It states no dollar figure. The document title calls the meeting a meeting with the Microsoft CEO. The readout's own heading says "Microsoft President and Vice Chair."

[Readout - A/AID Meeting with Microsoft CEO](https://www.usaid.gov/files/readout-a-aid-meeting-with-microsoft-ceo-d5ab8871045f.pdf), page 1.

In the committed USAID extract there is no assistance award to Google LLC, YouTube, or Meta Platforms, Inc. One USAID purchase order to Facebook Global Holdings I, LLC, `72067418P00054`, is $7,198.50, signed February 23, 2018, description "ANNUAL SUBSCRIPTION TO BOOST FACEBOOK POST TO STRATEGICALLY TARGETED AUDIENCES," with the rest of the description about regional outreach and health. [Award](https://www.usaspending.gov/award/CONT_AWD_72067418P00054_7200_-NONE-_-NONE-).

Microsoft Corporation's USAID awards in the extract are IT and events. The largest is `72001G19P00026`, $4,073,108.10, August 30, 2019–March 2, 2024, "PROFESSIONAL SUPPORT AND SERVICES" ([award](https://www.usaspending.gov/award/CONT_AWD_72001G19P00026_7200_-NONE-_-NONE-)). Next are `72001G24C00014`, $626,000, February 27, 2024, "IT MODERNIZATION FOLLOW-ON SERVICES," and `AIDOIGC1700002`, $317,690.72, September 28, 2017, IT infrastructure. Two Imagine Cup sponsorships are $100,000 (September 29, 2014) and $35,000 (September 17, 2013). The rest are software licenses and hardware. The 2019 support contract predates the December 2021 meeting. The Imagine Cup awards are years earlier.

**Innocent explanations.** A company's own announcement of $10 million, a $40 million company contribution, and ad credits are private spending. They are supposed to be missing from USAspending. A draft partnership and a meeting readout can produce no award. The Facebook purchase order is a mission boost of posts, two orders of magnitude smaller than the figures in the emails, and its description is about outreach rather than about the 2021 health-alliance fund. Microsoft selling USAID professional IT services is a different transaction from a conversation about vaccines and disaster relief. Google LLC also appears on Department of State purchases; those are a different agency from the USAID talking points and are not itemized here.

## 10. Democratic Openings pairs DevTech's IDIQ with a task-order number USAspending records under Making Cents

**Anomaly worth checking.** The report header names one contractor and one IDIQ. The task-order number in that header is on the parallel vehicle, with a different contractor and a Latin America and Caribbean purpose.

The Democratic Openings country list, pages 1 and 3, says it was prepared through the "Swift Expertise and Grounded Analytics Task Order (SEGA)," contract `7200AA19D00012`, task `7200AA20F00015`, contractor "DevTech Systems, Inc.," sponsoring office DDI, submitted November 22, 2022, approved January 3, 2023. The report does not state a dollar amount.

[WO 2 Democratic Openings FY 23 Country List (2023.01.10)](https://www.usaid.gov/files/wo-2-democratic-openings-fy-23-country-list-2023-01-10-b97d7fc59a9e.pdf), pages 1 and 3.

[USAspending: CONT_IDV_7200AA19D00012_7200](https://www.usaspending.gov/award/CONT_IDV_7200AA19D00012_7200). Recipient: DevTech Systems Inc. Obligation $25,000. Base and all options $70,000,000. Description: Analytical Services IV IDIQ for the Bureau for Democracy, Conflict and Humanitarian Assistance, Center of Excellence on Democracy.

[USAspending: CONT_AWD_7200AA20F00015_7200_7200AA19D00006_7200](https://www.usaspending.gov/award/CONT_AWD_7200AA20F00015_7200_7200AA19D00006_7200). This is task `7200AA20F00015`. Parent PIID `7200AA19D00006`. Recipient: Development Professionals Inc.-Making Cents International. Obligation $17,424,790.45. Base and all options $18,997,705. Description: support to the Latin America and Caribbean bureau's office for regional sustainable development, on democracy, human rights, and governance.

[USAspending: CONT_IDV_7200AA19D00006_7200](https://www.usaspending.gov/award/CONT_IDV_7200AA19D00006_7200). Same Making Cents recipient. Same Analytical Services IV description. Obligation $25,000. Base and all options $70,000,000.

The $25,000 figure is the amount obligated on each vehicle. The task order carries the $17.4 million obligation. The document's contract number is DevTech's vehicle. The document's task number is recorded under Making Cents' vehicle.

**Innocent explanations.** Two IDIQs with the same boilerplate, the same $25,000 minimum, and the same $70,000,000 base-and-all-options field are easy to transpose on a cover page. The task number can be a work-order identifier that the writer paired with the wrong parent. A novation or a subcontract can put DevTech staff on a Making Cents task order, or the reverse, without the header keeping up. The DCHA name in the IDIQ description and the DDI name on the 2022 report can both be right if the bureau was reorganized between award and delivery. The $25,000 is not the cost of the country list.

## Caveats

- The committed award table is USAID as awarding agency, funding agency, or both, from October 1, 2007 through September 30, 2026, and only for recipients the pipeline matched at confidence 0.85 or higher. A recipient can hold awards that this table never stored. IREX is the clearest case: the pattern `^IREX$` misses International Research and Exchanges Board Inc., and the IREX awards in finding 7 were read from the API.
- A masked recipient, Miscellaneous Foreign Awardees or Domestic Awardees (Undisclosed), is a published category. Several of the activities are marked "(SBU)" on the sheet. The mask is the anomaly only because the documents name an implementer on the same award number.
- Subaward counts are counts of reported subawards. A zero can mean there were no subawards, or that the prime was foreign, below the reporting threshold, or masked in a way that omitted them. Reported subaward totals can also exceed the obligation at an earlier increment, as on the Notre Dame award.
- CFDA 98.001, the usual code on these USAID assistance awards, is generic foreign assistance. It does not confirm or contradict a disinformation purpose. The purpose evidence is the description text and the document.
- Co-mention of a company and a program in one file is not a statement that an award funded that program. The Google, Facebook, and Microsoft dollar sentences describe company money or a meeting. The GDI $100 million sentence describes ad revenue.
- The activity sheet is undated. The program review is August 2023. A match to an intermediate running total is evidence about timing, and it depends on the sheet having been filled while that total was current. Where the sheet has no date, this note says "near" or gives the modification dates and stops.
- The $60 million sentence is a category of "media-related programs." The $358 million sentence is attributed to a EUR/ACE and GEC analysis, and the same paragraph says exact numbers are hard to capture. This note does not treat either figure as a total the award table should equal.
- On the Ukraine media program, the Belarus media activity, and Transformation Communications, the award-detail description field reads "OVERSEAS ASSISTANCE" or "OVERSEAS CONTRACT." The program names appear on individual modifications.
- Identifier strings in the release are noisy. This note uses award numbers that appear as structured fields on the activity sheet or the SEGA cover, then checks those numbers. It does not treat every "AID" token in a memo as an award id.
- Pages that are images depend on reading the render or on the release OCR. The GDI funder and partner pages, and the Alliance for Advancing Health Online email, were handled that way. The $40 million sentence is the OCR text of an image page.
- Redactions were left as they are. Incomplete email local-parts were not completed. No person was identified from a redaction.
- This comparison did not re-adjudicate whether a program was a good use of funds. It compares names, amounts, dates, and subrecipient lists.
