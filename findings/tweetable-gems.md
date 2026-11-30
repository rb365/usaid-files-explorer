# Tweetable gems from the USAID Files ledger

Twenty-five ranked items. The joke can be blunt. The dollar, the name, and the description are the ones on the record.

Checked on 30 November 2026. Prime-award dollars are `total_obligation` and `total_outlay` from `GET https://api.usaspending.gov/api/v2/awards/{id}/`. Subaward dollars are the `amount` on `POST /api/v2/subawards/` for that prime, matched by subaward number. The public award page is a JavaScript shell (HTTP 200); the API is the record that page loads. Every award URL below returned HTTP 200 the same day.

The Parquet tables in `site/public/data/` are only USAID awards to organizations named in the November 2026 USAID Files release. They were the search index. Colombia awards to ARD, Olgoonik, and Palladium are not in those tables. They were found with a live USAspending keyword search and then opened on the award-detail API.

Two document quotes were checked against PDF bytes of the same `usaid.gov` file URL, retrieved through the Internet Archive because a direct request received a Cloudflare challenge. The quotes match the text stored in `pages.parquet`.

Subaward links go to the prime award page. The subaward number is the way to find the line.

## Colombia, coca, and the hippos

No USAID award in the API search window (2007-10-01 through 2026-09-30), across contracts, grants, and IDVs, has the description words cocaine, Escobar, or hippopotamus.

The word hippo hits two unrelated records. Grant `AIDOAAF1600054`, to the Institute for Financial Management & Research, is obligated at $140,000 (outlays $10,000) for "evaluation Hippocampus Learning Centres," a pre-primary program in India: https://www.usaspending.gov/award/ASST_NON_AIDOAAF1600054_072. In the local subaward table, Hippo Logistics Limited has two Nigeria lines: one is "long haul transportation of LLINS," and the other description is only the company name. Neither is an animal.

The pages and mentions tables have no hippo. Where the letters coca appear, they are the byline Nithin Coca and the outlet name Coda, not the crop. The name Escobar in those files is Marcela Escobari, a USAID official, not Pablo Escobar. Local award descriptions have no coca either.

The award that does say coca is CDLO, ranked first. Tierra Dorada's "licit livelihoods" line is artisanal mining, ranked 23. CELI's description does not mention coca at all; it is listed under "checked and not ranked."

## Ranked gems

### 1. CDLO: the contract that actually says coca

**Fact.** IDV `AID514H1700002`, recipient ARD, INC., signed 22 August 2017, period 22 August 2017 through 10 April 2024. Award-detail `total_obligation` $70,048,083. `total_outlay` $55,882,319.68. `base_and_all_options` $71,548,083. Place of performance country is blank on the IDV. The description is a USAID/Colombia activity, Community Development and Licit Opportunities (CDLO). It says the work includes "the promotion of illegal crops substitution and alternative development," "coca reduction," communities "whose continued disengagement will exacerbate the coca problem," and "efforts to reduce coca production." It also covers social capital, citizen participation, and peace-process work.

**Link.** https://www.usaspending.gov/award/CONT_IDV_AID514H1700002_7200

**Tweet.** USAID obligated $70,048,083 to ARD for Colombia's CDLO program. The contract says the work includes coca reduction, or disengagement will "exacerbate the coca problem." Hippos are not in the record. https://www.usaspending.gov/award/CONT_IDV_AID514H1700002_7200

**Caveat.** This is an IDV for rural development in conflict-affected communities, not a purchase of coca and not a hippo program. Nothing in the description, and nothing in the hippo keyword search, funds or mentions Escobar's hippos. Outlays are $55,882,319.68, not the full obligation. The place-of-performance country field is empty; Colombia is in the description.

### 2. Comedy and satire for voters in Osun

**Fact.** Subaward `18-14193-NIE.0-1587` under prime `AID620A1400003` (National Democratic Institute for International Affairs, "Procurement of electoral empowerment of CSO project"). Subrecipient Pilot Media Initiatives, Inc. Action date 1 June 2018. Amount $407,424. Description: "Voter education using comedy & satire in Osun State (Nigeria)." The prime obligation is $32,345,002 and the prime outlay is $5,421,790.50.

**Link.** https://www.usaspending.gov/award/ASST_NON_AID620A1400003_072

**Tweet.** USAID funded voter education in Osun State, Nigeria, "using comedy & satire": a $407,424 subaward to Pilot Media Initiatives, action date 2018-06-01. https://www.usaspending.gov/award/ASST_NON_AID620A1400003_072

**Caveat.** $407,424 is the reported subaward line, not the whole election program. The prime is a $32,345,002 NDI award.

### 3. "Rage of recipes"

**Fact.** Subaward `PO18001038` under prime `AID278LA1400001` (Family Health International). Subrecipient Bamyan Media. Action date 6 November 2017. Amount $249,812. Description: "Bamyan Media: showcase quality, diversity and rage of recipes in Jordan to promote Jordanian produce and food." The prime description is "Commit funds for local enteprise support project" (that spelling). Prime obligation $63,799,843. Prime outlay on the detail record $550,020.17.

**Link.** https://www.usaspending.gov/award/ASST_NON_AID278LA1400001_072

**Tweet.** A $249,812 USAID subaward to Bamyan Media was to showcase the "quality, diversity and rage of recipes" and promote Jordanian food. Rage is the word on the record. https://www.usaspending.gov/award/ASST_NON_AID278LA1400001_072

**Caveat.** "Rage" is the recorded spelling; it may be a data-entry error for "range." This is one small-enterprise subaward under Jordan's Local Enterprise Support Project. The prime's current outlay is $550,020.17 against a $63,799,843 obligation, so the subaward figure does not reconcile to prime outlays.

### 4. Dreamboat Theatre, for malaria

**Fact.** Subaward `4366-2014-0014-DREAMBOAT` under prime `AID620A001000017` (Family Health International, Nigeria Malaria Action Program for States). Subrecipient Dreamboat Theatre for Development Foundation. Action date 1 October 2014. Amount $34,072. Description: Dreamboat, "using strategic behavior change communication for malaria prevention and treatment in 4 wards of 4 LGAs in Cross River State." Prime obligation $77,971,039. Prime outlay on the detail record is −$210,564.93.

**Link.** https://www.usaspending.gov/award/ASST_NON_AID620A001000017_072

**Tweet.** The Dreamboat Theatre for Development Foundation got $34,072 under a USAID malaria program for behavior-change theatre in 4 wards of Cross River, Nigeria. https://www.usaspending.gov/award/ASST_NON_AID620A001000017_072

**Caveat.** The theatre grant is a reported subaward inside a large malaria program. The prime's current outlay is negative, so do not describe $34,072 as cash the prime has outlaid.

### 5. Internews and Kazakhstan, the one already in circulation

**Fact.** Three Internews awards with place of performance Kazakhstan, plus a later information-integrity award:

| Award | Obligation | Outlay | Period | What the description says |
| --- | --- | --- | --- | --- |
| `AID115A000400011` | $8,901,304 | not reported | 29 Sep 2005–30 Sep 2009 | A program "promoting sustained increase in the quality" (the API text ends there) |
| `AID176A000900027` | $14,208,694 | not reported | 1 Oct 2009–30 Sep 2014 | "The purpose is to implement Media Support Initiative program" |
| `72011518CA00001` | $15,000,000 | $13,672,299.77 | 1 Oct 2018–30 Sep 2023 | Central Asia Media Program: a more balanced information environment in Central Asia |
| `72011523CA00001` | $4,523,793 | $2,985,824.92 | 1 Oct 2023–30 Sep 2028 | Central Asia Information Integrity Activity, on disinformation |

**Link.** 2018 award: https://www.usaspending.gov/award/ASST_NON_72011518CA00001_072 — 2009 award: https://www.usaspending.gov/award/ASST_NON_AID176A000900027_072

**Tweet.** Internews, place of performance Kazakhstan: $14,208,694 (2009) and $15,000,000 (2018). The 2018 award is the Central Asia Media Program, not a Kazakhstan-only show. https://www.usaspending.gov/award/ASST_NON_72011518CA00001_072

**Caveat.** $14.2 million is a rounding of $14,208,694. The 2018 and 2023 descriptions are Central Asia programs; Kazakhstan is the place-of-performance country, not the only country named in the text. The 2005 description is truncated on the API. None of these descriptions mentions a film, a comedian, or Borat.

### 6. One illicit-crops consultant

**Fact.** Task order `72051418F00005`, generated id `CONT_AWD_72051418F00005_7200_AID514I1400001_7200`. Recipient Olgoonik Technical Services, LLC. Place of performance Colombia. Period 2 January 2018 through 21 June 2018. Signed 22 December 2017. `total_obligation` $70,960.14. `base_exercised_options` $70,960.14. `total_outlay` is null on the award detail (the search endpoint returned 0). Description: "to provide one (1) illicit crops consultant" to support "the ANT" on a "land titling sweep methodology in areas with illicit crops." A second Olgoonik task order, `72051419F00009`, is obligated at $34,508.35, with base and exercised options of $102,424, from 27 March 2019 through 27 September 2019. It buys "expertise on issues related to illicit crop substitution efforts" for the Rural Economic Development office, tied to land policy. Its outlay is also null.

**Link.** https://www.usaspending.gov/award/CONT_AWD_72051418F00005_7200_AID514I1400001_7200 — second order: https://www.usaspending.gov/award/CONT_AWD_72051419F00009_7200_AID514I1400001_7200

**Tweet.** USAID's Colombia task order bought "one (1) illicit crops consultant" for $70,960.14. Olgoonik, 2 Jan–21 Jun 2018, for a land-titling sweep in areas with illicit crops. https://www.usaspending.gov/award/CONT_AWD_72051418F00005_7200_AID514I1400001_7200

**Caveat.** The $70,960.14 is an obligation for one consultant slot over about six months, inside a land-titling task order. The record does not spell out "ANT." No outlay is posted. The $34,508.35 order is a separate task order. Its base and exercised options are $102,424, which is not the current obligation.

### 7. Clowns Without Borders, two lines

**Fact.** Subaward number `1059.0058`, twice, both action date 29 September 2021, under prime `AID613A1500009` (Family Health International, a Zimbabwe HIV care and treatment program, obligation $59,296,344, outlay $32,217,560.98). Subrecipient Clowns Without Borders-South Africa. One row is +$63,118.26, description "Clowns Without Borders - South Africa." The other is −$20,020.00, description "Clowns Without Borders, South Africa: ZHCT-DREAMS."

**Link.** https://www.usaspending.gov/award/ASST_NON_AID613A1500009_072

**Tweet.** Clowns Without Borders-South Africa, one subaward number, two actions both dated 2021-09-29, on a Zimbabwe HIV award: +$63,118.26 and −$20,020. https://www.usaspending.gov/award/ASST_NON_AID613A1500009_072

**Caveat.** USAspending did not publish a single net. Adding the two rows is arithmetic, not a field on the record. The negative line is tagged ZHCT-DREAMS, on an HIV award. This is not a circus tour.

### 8. The Dubai GOLFOOD Show

**Fact.** Subaward `SUB-644` under prime `AID664C1700001` (Chemonics, Tunisia jobs / BRCP II, obligation $77,602,104, outlay $69,625,147.84). Subrecipient 2020 Development Company, L.L.C. Action date 25 January 2019. Amount $64,296. Description: prepare and conduct "Tunisia Jobs' participation in the 2019 Dubai GOLFOOD Show taking place on February 17-21, 2019," including reviewing Tunisian participants and coordinating a business-to-business mission.

**Link.** https://www.usaspending.gov/award/CONT_AWD_AID664C1700001_7200_-NONE-_-NONE-

**Tweet.** A Tunisia jobs subcontract, $64,296, was for the "2019 Dubai GOLFOOD Show," 17–21 Feb, to set up business meetings for Tunisian firms. GOLFOOD is the spelling on the record. https://www.usaspending.gov/award/CONT_AWD_AID664C1700001_7200_-NONE-_-NONE-

**Caveat.** The description spells it GOLFOOD. This note does not rewrite that to the trade show's usual name. The $64,296 is a subcontract for participation and meetings, not a claim that USAID bought the show.

### 9. Team building at a golf resort

**Fact.** Subaward `PUR-NAI-17-0191` under prime `AID615TO1500001` (DAI Global LLC, Kenya Integrated Water, Sanitation and Hygiene / KIWASH, obligation $58,166,728, outlay $15,855,392). Subrecipient "Green Park Golf & Country Complex Ltd trading as the Great Rift Valley Lodge & Golf Resort." Action date 30 July 2017. Amount $55,258. Description: "KIWASH team building- July 2017."

**Link.** https://www.usaspending.gov/award/CONT_AWD_AID615TO1500001_7200_AIDOAAI1400049_7200

**Tweet.** USAID's Kenya water project paid the Great Rift Valley Lodge & Golf Resort $55,258. The description is "KIWASH TEAM BUILDING- JULY 2017." https://www.usaspending.gov/award/CONT_AWD_AID615TO1500001_7200_AIDOAAI1400049_7200

**Caveat.** The golf is in the vendor's legal name. The description is a team-building event for a water and sanitation project, not a golf program. $55,258 is the subcontract, inside a $58,166,728 prime.

### 10. An e-gaming rulebook, next to e-sports

**Fact.** Subaward `ERA-RFP-076` under prime `72027822F00001` (Chemonics task order under the Jordan Economic Reform Activity IDIQ, obligation $54,853,773.99, outlay $44,723,922.17). Subrecipient International Business Legal Associates. Action date on the line 29 September 2026. Amount $47,033.90. Description: "Develop a focused e-gaming regulatory policy framework that builds on and complements ERA's e-sports work while addressing issues specific to e-gaming and game development businesses."

**Link.** https://www.usaspending.gov/award/CONT_AWD_72027822F00001_7200_72027821D00003_7200

**Tweet.** A $47,033.90 subcontract on USAID's Jordan economic-reform task order is an e-gaming regulatory policy that "builds on and complements" the project's e-sports work. https://www.usaspending.gov/award/CONT_AWD_72027822F00001_7200_72027821D00003_7200

**Caveat.** This is a policy-framework subcontract, not a payment to a game studio or a tournament. It is one line inside a $54.9 million economic-reform task order. The action date stored on the subaward is 29 September 2026.

### 11. A corporate whiteboard animation

**Fact.** Subaward `PUR-WDC-19-0010` under prime `AIDOAAC1700090` (DAI Global LLC, "Expanding use of blended finance solutions to support USAID priorities," obligation $168,677,909.04, outlay $154,827,214.36). Place of performance on the prime is Bethesda, Maryland. Subrecipient Cognitive Media Ltd. Action date 2 May 2019. Amount $33,673. Description: "Corporate whiteboard animation video."

**Link.** https://www.usaspending.gov/award/CONT_AWD_AIDOAAC1700090_7200_-NONE-_-NONE-

**Tweet.** Subcontract PUR-WDC-19-0010 is $33,673. The description is "CORPORATE WHITEBOARD ANIMATION VIDEO." Recipient: Cognitive Media Ltd. https://www.usaspending.gov/award/CONT_AWD_AIDOAAC1700090_7200_-NONE-_-NONE-

**Caveat.** The description is singular ("video") and gives no runtime. $33,673 is the subcontract amount, not a unit price per minute. The prime is a $168,677,909.04 blended-finance contract.

### 12. Curriculum priced at $9,999,999

**Fact.** Award `AID623IO1500001`, recipient UNICEF, place of performance Somalia, 30 September 2015 through 29 September 2020. Description: "New alternative basic education (ABE) curriculum for grades 1-8." `total_obligation` $9,999,999. `total_outlay` $2,960,204.92.

**Link.** https://www.usaspending.gov/award/ASST_NON_AID623IO1500001_072

**Tweet.** UNICEF's award for a new alternative basic-education curriculum in Somalia, grades 1–8, is obligated at $9,999,999. Outlays on the same record: $2,960,204.92. https://www.usaspending.gov/award/ASST_NON_AID623IO1500001_072

**Caveat.** The odd figure is the obligation. Outlays are $2,960,204.92. Do not tweet this as $10 million spent.

### 13. A $31,034 coca study in Peru

**Fact.** Purchase order `72052723P00010`, recipient recorded as "Foreign awardees (undisclosed)." Place of performance Peru. Period 22 December 2022 through 7 July 2023. `total_obligation` $31,034. `total_outlay` $31,034. Description: "Contract the services to perform coca and deforestation study."

**Link.** https://www.usaspending.gov/award/CONT_AWD_72052723P00010_7200_-NONE-_-NONE-

**Tweet.** USAID purchase order, Peru, $31,034, fully outlaid: "contract the services to perform coca and deforestation study." Recipient: foreign awardees, undisclosed. https://www.usaspending.gov/award/CONT_AWD_72052723P00010_7200_-NONE-_-NONE-

**Caveat.** The recipient is undisclosed on the record, and this note does not identify one. The word on the award is coca, paired with deforestation. It is a study purchase order, not an eradication campaign, and it is Peru, not Colombia.

### 14. Micro franchise salon

**Fact.** Subaward `17-MSE-UNS-017-003-152` under the same Jordan enterprise prime as gem 3, `AID278LA1400001`. Subrecipient Lama Abdulhadi Teaching Beauty Center. Action date 8 March 2015. Amount $132,968. Description: "Markez Lama Abdulhadi le taalem al tajmeel: micro franchise salon."

**Link.** https://www.usaspending.gov/award/ASST_NON_AID278LA1400001_072

**Tweet.** Lama Abdulhadi Teaching Beauty Center got a $132,968 USAID subaward described as "micro franchise salon," under Jordan's enterprise-support project. https://www.usaspending.gov/award/ASST_NON_AID278LA1400001_072

**Caveat.** Same prime-outlay problem as gem 3: the Jordan enterprise award's current outlay is $550,020.17 against a $63,799,843 obligation. This is a reported small-business subaward, not a national salon program.

### 15. A chocolatier, at $27,853.11

**Fact.** Subaward `15-MSE-APS-002-200-62`, same Jordan prime. Subrecipient Giada Establishment for Chocolate. Action date 23 November 2017. Amount $27,853.11. Description: "Giada Foundation for Chocolate: support HBB chocolatier."

**Link.** https://www.usaspending.gov/award/ASST_NON_AID278LA1400001_072

**Tweet.** Giada Establishment for Chocolate, $27,853.11 subaward: "support HBB chocolatier," inside USAID's Jordan local-enterprise project. https://www.usaspending.gov/award/ASST_NON_AID278LA1400001_072

**Caveat.** The recipient name and the description name differ by one word (Establishment versus Foundation). Both are on the subaward row. Same prime-outlay caveat as gems 3 and 14. HBB is not spelled out on the row.

### 16. Lunch and a coffee break, $36,600

**Fact.** Subaward `REL-EBL-19-0736` under IDV `AID267H1700001` (DAI Global LLC, Iraq Governance Performance and Accountability, obligation $172,010,152, outlay $113,841,776.97). Subrecipient Divan Hotel Erbil. Action date 1 December 2019. Amount $36,600. Description: "Transportation, lunch and coffee break for participants for the NIFI event from 4th-5th Dec. 2019."

**Link.** https://www.usaspending.gov/award/CONT_IDV_AID267H1700001_7200

**Tweet.** Divan Hotel Erbil was paid $36,600 for "transportation, lunch and coffee break" for a USAID Iraq event on 4–5 Dec 2019. No headcount is in the description. https://www.usaspending.gov/award/CONT_IDV_AID267H1700001_7200

**Caveat.** The description covers transport as well as lunch and coffee, for a two-day event, with no headcount, so there is no honest per-person figure. NIFI is not spelled out. The prime is a $172 million Iraq governance IDV.

### 17. Football4Peace

**Fact.** Subaward `S-17-074` under prime `AID615A1600001` (International Foundation for Electoral Systems, Kenya Electoral Assistance Program 2017, obligation $20,549,037, outlay −$8,839.01). Subrecipient Mathare Youth Sports Association. Action date 1 April 2017. Amount $247,329. Description: IFES will work with MYSA "to prevent violence and promote national unity before, during and after the national elections in August 2017 through the Football4Peace initiative."

**Link.** https://www.usaspending.gov/award/ASST_NON_AID615A1600001_072

**Tweet.** IFES subawarded $247,329 to Mathare Youth Sports Association for Football4Peace, to work around Kenya's August 2017 election. https://www.usaspending.gov/award/ASST_NON_AID615A1600001_072

**Caveat.** The purpose on the subaward is election-period violence prevention, using football. The prime's current outlay is negative. $247,329 is the subaward line, not the $20,549,037 election program.

### 18. Visit Tunisia, $4 under $22.5 million

**Fact.** IDV `72066421D00003`, recipient Chemonics International, Inc. Period 20 May 2021 through 19 May 2026. Place of performance is blank. `total_obligation` $22,499,996. `total_outlay` $20,948,563.60. Description: the Visit Tunisia activity will "capitalize on Tunisia's natural, cultural, heritage and historical sites to develop a more diversified and high quality sector that contributes to broad based economic growth."

**Link.** https://www.usaspending.gov/award/CONT_IDV_72066421D00003_7200

**Tweet.** Visit Tunisia is obligated at $22,499,996 (outlays $20,948,563.60). The description is tourism built on Tunisia's natural, cultural, heritage and historical sites. https://www.usaspending.gov/award/CONT_IDV_72066421D00003_7200

**Caveat.** This is an IDV obligation for a tourism-sector activity, not a hotel bill. The place-of-performance field is empty; Tunisia is in the description. Outlays are $20,948,563.60. Base and all options on the same record are $49,287,901.

### 19. Grassroot Soccer, and a second line

**Fact.** Two subawards under prime `AID674A1400009` (Family Health International, "Capacity development and support," obligation $144,180,528, outlay $68,583,106.04). Both action date 26 April 2019, both to Grassroot Soccer South Africa. `943.0066` is $532,564, description "DREAMS: community mobilization and norms change initiative." `0943.0066` is $99,980, with that project title pasted twice.

**Link.** https://www.usaspending.gov/award/ASST_NON_AID674A1400009_072

**Tweet.** Grassroot Soccer South Africa: a $532,564 subaward titled "DREAMS: community mobilization and norms change." A second line, 0943.0066, is $99,980. Don't add them. https://www.usaspending.gov/award/ASST_NON_AID674A1400009_072

**Caveat.** The description says norms change under the DREAMS title. It does not say the money bought a league, a stadium, or kits. The two subaward numbers are both on the API; summing them is not a published total. The prime is a $144,180,528 health-capacity award.

### 20. "Short-term" drivers, seventeen months

**Fact.** Contract `AID521O1200080`, recipient Chemonics International, Inc. Place of performance Haiti. Period 1 June 2012 through 31 October 2013. `total_obligation` $57,238. Outlay not reported. Description: "Short-term logistical support (two drivers and transportation support) to USAID/Haiti in Cap Haitien."

**Link.** https://www.usaspending.gov/award/CONT_AWD_AID521O1200080_7200_-NONE-_-NONE-

**Tweet.** Chemonics, $57,238: "short-term logistical support (two drivers and transportation support)" for USAID/Haiti in Cap-Haitien. Period on the record: 1 Jun 2012–31 Oct 2013. https://www.usaspending.gov/award/CONT_AWD_AID521O1200080_7200_-NONE-_-NONE-

**Caveat.** The description includes transportation, not wages alone, so $57,238 is not a salary for two people. "Short-term" is the record's word for a period of nearly 17 months. No outlay is posted.

### 21. $7,499,999 and a description that does not parse

**Fact.** Contract `7200AA22F00006`, recipient Chemonics International, Inc. Place of performance Burma. Period 20 December 2021 through 5 September 2026. `total_obligation` $7,499,999. `total_outlay` $7,209,219.01. Description, in full: "EO14042 - Chemonics to under SWIFT 5-programs."

**Link.** https://www.usaspending.gov/award/CONT_AWD_7200AA22F00006_7200_7200AA19D00015_7200

**Tweet.** Chemonics award 7200AA22F00006 is obligated at $7,499,999. The description is "EO14042 - CHEMONICS TO UNDER SWIFT 5-PROGRAMS." Place of performance: Burma. https://www.usaspending.gov/award/CONT_AWD_7200AA22F00006_7200_7200AA19D00015_7200

**Caveat.** The description is garbled. This note does not invent what "SWIFT 5-programs" means. Outlays are $7,209,219.01. EO14042 was a federal contractor vaccination order; the award text only cites the label.

### 22. Mercury in the gold mines, not the hippos

**Fact.** Contract `AID514C1500003`, recipient Chemonics International, Inc. Place of performance Colombia. Period 23 September 2015 through 30 April 2021. `total_obligation` $22,122,365. `total_outlay` $6,043,435.23. The description says the purpose is to help Colombia reduce the environmental impacts of small-scale gold mining, "with special emphasis on eliminating the use of mercury" and recuperating degraded areas. It estimates the project at approximately $20 million, with an activity fund of 65 percent, building on the mining component of USAID/BioREDD+. "Artisanal and small-scale miners (ASM) in selected municipalities of Antioquia and Choco are the main target communities."

**Link.** https://www.usaspending.gov/award/CONT_AWD_AID514C1500003_7200_-NONE-_-NONE-

**Tweet.** USAID obligated $22,122,365 to cut small-scale gold mining's impact in Colombia, with "special emphasis on eliminating the use of mercury," in Antioquia and Choco. No hippos. https://www.usaspending.gov/award/CONT_AWD_AID514C1500003_7200_-NONE-_-NONE-

**Caveat.** Antioquia is the department where Escobar's hippos live. This contract does not mention hippos, coca, cocaine, or Escobar. Outlays are $6,043,435.23 of the $22,122,365 obligation. The description's own estimate says approximately $20 million; the obligation is $22,122,365. "Choco" is the record's spelling.

### 23. Tierra Dorada is mining, not coca

**Fact.** Contract `72051423C00001`, recipient Chemonics International, Inc. Place of performance Colombia. Period 23 December 2022 through 12 February 2025. `total_obligation` $15,122,519.76. `total_outlay` $10,168,125.68. Base and exercised options are $24,999,016. Description: the goal of USAID Tierra Dorada "is to reduce greenhouse gas emissions, promote biodiversity conservation and support licit livelihoods through the development and support of socially and environmentally responsible ASM activities." The companion mining award in gem 22 spells ASM out as artisanal and small-scale miners.

**Link.** https://www.usaspending.gov/award/CONT_AWD_72051423C00001_7200_-NONE-_-NONE-

**Tweet.** Tierra Dorada, Colombia, $15,122,519.76 obligated: greenhouse gases, biodiversity, and "licit livelihoods" through responsible ASM. That is mining, not coca. https://www.usaspending.gov/award/CONT_AWD_72051423C00001_7200_-NONE-_-NONE-

**Caveat.** "Licit livelihoods" here is in the same sentence as ASM, greenhouse gases, and biodiversity. It is not the coca-substitution language used on CDLO (gem 1). Outlays are $10,168,125.68. Do not round the obligation to $15.1 million if the exact figure is the point.

### 24. The $220 dinner that did not happen

**Fact.** Released email, "Re: Invite for Administrator Power: Dinner with Neal Mohan, Head of YouTube, March 29," page 1 of the PDF. On 23 March 2023 a YouTube government-affairs message says that because of government ethics rules, Ambassador Power "will need to pay the per person cost associated with the dinner. As of now, the estimated per person cost, including gratuity and tax, is $220." The same afternoon USAID's scheduling office writes, "Unfortunately, it looks like we have a conflict, but she really appreciates the invite!" YouTube replies that it understands and asks the office to "please send the Administrator Neal's best."

**Link.** https://www.usaid.gov/files/re-invite-for-administrator-power-dinner-with-neal-mohan-head-of-youtube-march-29-0131b562c494.pdf

**Tweet.** YouTube told USAID a 29 Mar 2023 dinner with Neal Mohan was $220 a person, "including gratuity and tax." Her office then said she had a conflict. https://www.usaid.gov/files/re-invite-for-administrator-power-dinner-with-neal-mohan-head-of-youtube-march-29-0131b562c494.pdf

**Caveat.** $220 is YouTube's estimate of a per-person cost that would have been invoiced. The thread says she had a conflict. It is not a USAspending obligation and not a payment. Direct download of the usaid.gov URL hit a Cloudflare challenge from this client; the quote was checked on the Internet Archive PDF of that same URL, page 1.

### 25. Influencers, yes. TikTok, no.

**Fact.** "Second Summit for Democracy - Call to Action Message," page 3 of the PDF. The campaign-guidance bullets read: "Please post with on your own established social media platforms such as Facebook, Twitter, and Instagram with the hashtag #SummitForDemocracy." The next bullet is "No use of the Tik Tok platform." The same page says a post with that hashtag may be amplified by U.S. government accounts. No dollar amount is printed on the page. Page 1 of the same file asks for a short video, "45 second-2 minutes," filmed with the influencer's own equipment, "e.g. Smartphone."

**Link.** https://www.usaid.gov/files/s4d2-usaid-call-to-action-campaign-influencer-message-2-a19ec05f882e.pdf

**Tweet.** USAID's Summit for Democracy guidance: post on Facebook, Twitter, or Instagram with #SummitForDemocracy. The next bullet is "No use of the Tik Tok platform." https://www.usaid.gov/files/s4d2-usaid-call-to-action-campaign-influencer-message-2-a19ec05f882e.pdf

**Caveat.** This is a staff guidance memo, not an award. It states no budget. "Tik Tok" is the spelling on the page. The quote was checked on the Internet Archive PDF of that usaid.gov URL, page 3.

## Checked and not ranked

These are real records. They are not in the 25 because the description will not carry the obvious joke, the figure is a duplicate risk, or the line names a private individual.

**CELI, the award that does not say coca.** `AID514C1200001`, Chemonics, place of performance Colombia, 12 October 2011 through 31 May 2024. Obligation $79,587,342.01. Outlay not reported. The entire description is "CELI-Northern&Southern regions program." A search of the award-detail JSON found no coca, cocaine, hippo, illicit, or livelihood. Not used. https://www.usaspending.gov/award/CONT_AWD_AID514C1200001_7200_-NONE-_-NONE-

**Palladium, licit agribusiness where illicit crops are common.** IDV `72051423D00002`, Palladium International LLC, signed 14 February 2023. Obligation $15,708,167.90. Outlay $12,683,409.99. `base_and_all_options` $51,580,353. Description: expand "licit, profitable and climate-smart agri-business models" for rural producers "in conflict-affected regions with high prevalence of illicit crops." Solid, and it overlaps CDLO, so it is not a second tweet. Do not quote the $51,580,353 ceiling as the amount spent. https://www.usaspending.gov/award/CONT_IDV_72051423D00002_7200

**More one-dollar-short obligations**, same API check: UNICEF Yemen `720FDA18IO00119`, obligation $19,999,998, outlay $18,201,773.91, humanitarian health, nutrition, WASH, and child protection. UNICEF South Sudan `AID668IO1700002`, obligation $59,999,982, outlay $24,219,478.47, "integrated essential emergency education services." https://www.usaspending.gov/award/ASST_NON_720FDA18IO00119_072 and https://www.usaspending.gov/award/ASST_NON_AID668IO1700002_072

**Office supplies and three tablets.** `720LAC18PC00016`, Amazon Web Services, Inc., obligation $813.81, description "Office supplies from Amazon," place of performance United States. The legal name is AWS, not the storefront. https://www.usaspending.gov/award/CONT_AWD_720LAC18PC00016_7200_-NONE-_-NONE- — `AID388V1500014`, Microsoft, obligation $2,956.98, "supply of 3 units of Surface Pro 3 with covers," place of performance Bangladesh. $2,956.98 divided by 3 is $985.66. https://www.usaspending.gov/award/CONT_AWD_AID388V1500014_7200_-NONE-_-NONE-

**MUSIC 4.0.** Subaward `2020008` under `AIDOAAA1700033` (DAI Global LLC, Digital Frontiers, obligation $81,691,936, outlay $75,917,836.91). The Sound Initiative Music Academy, 21 December 2020, $66,751.17. Description: "MUSIC 4.0." https://www.usaspending.gov/award/ASST_NON_AIDOAAA1700033_072

**Left out on purpose.** A National Defense University tuition award of $3,375 names a private individual in the description and is omitted. A Jordan beekeepers subaward of $62,016 (`A-14-MSE-RFA-1-36-03`, description spelling "beekers") is real, but a sibling subaward number carries offsetting entries of +$780,934 and −$703,316.80, so it is a bad tweet. Two Mining Indaba 2024 sponsorship lines are each $121,171 to the same recipient; they may be the same sponsorship reported twice. The February 2022 disinformation memo and a later program review discuss an online comedy outlet and a $35 million Ukraine media program later extended by $40 million, and a data sheet prints $75 million on award `72012118CA00001`. The live award-detail record for that id is obligation $95,125,000, recipient "Miscellaneous foreign awardees," description "Overseas assistance." Those figures do not match, so there is no Ukraine comedy tweet here.
