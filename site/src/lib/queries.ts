import { likePattern } from "./format";
import type { FilterOption, Filters } from "./filters";
import { query } from "./db";

const MATCHED = `
  matched AS (
    SELECT recipient_key,
           max(confidence) AS confidence,
           arg_max(method, confidence) AS method,
           arg_max(entity_id, confidence) AS entity_id,
           arg_max(recipient_name, confidence) AS matched_name,
           bool_or(include_in_totals) AS include_in_totals
    FROM entity_matches
    WHERE recipient_key IS NOT NULL
    GROUP BY recipient_key
  )
`;

function paramsFor(filters: Filters, extra?: Record<string, string | number | null>) {
  return {
    year: filters.year ? Number(filters.year) : null,
    country: filters.country || null,
    docCountry: filters.docCountry || null,
    recipient: filters.recipient || null,
    program: filters.program || null,
    awardType: filters.awardType || null,
    document: filters.document || null,
    office: filters.office || null,
    note: filters.note || null,
    q: filters.q ? likePattern(filters.q) : null,
    ...extra,
  };
}

const AWARD_PREDICATE = `
  ($year IS NULL OR a.fiscal_year = $year)
  AND ($country IS NULL OR a.place_country_code = $country)
  AND ($recipient IS NULL OR a.recipient_key = $recipient)
  AND ($awardType IS NULL OR a.award_type_group = $awardType)
  AND ($office IS NULL OR nullif(trim(a.awarding_office), '') = $office)
  AND ($note IS NULL OR a.quality_flags LIKE '%' || $note || '%')
  AND ($q IS NULL OR a.recipient_name ILIKE $q ESCAPE '!' OR a.award_id ILIKE $q ESCAPE '!' OR coalesce(a.description, '') ILIKE $q ESCAPE '!')
  AND ($document IS NULL OR EXISTS (
    SELECT 1
    FROM entity_matches em
    JOIN mentions recipient_mention ON recipient_mention.entity_id = em.entity_id
    WHERE em.recipient_key = a.recipient_key
      AND em.include_in_totals
      AND recipient_mention.doc_id = $document
  ))
  AND ($program IS NULL OR EXISTS (
    SELECT 1
    FROM entity_matches em
    JOIN mentions recipient_mention ON recipient_mention.entity_id = em.entity_id
    JOIN mentions program_mention
      ON program_mention.doc_id = recipient_mention.doc_id
     AND program_mention.entity_id = $program
    WHERE em.recipient_key = a.recipient_key
      AND em.include_in_totals
  ))
  AND ($docCountry IS NULL OR EXISTS (
    SELECT 1
    FROM entity_matches em
    JOIN mentions recipient_mention ON recipient_mention.entity_id = em.entity_id
    JOIN mentions country_mention
      ON country_mention.doc_id = recipient_mention.doc_id
     AND country_mention.entity_id = $docCountry
    WHERE em.recipient_key = a.recipient_key
      AND em.include_in_totals
  ))
`;

export async function overview() {
  const [counts, totals, timeTotals, top, checks, filesWithoutAmounts, subawardTotals] = await Promise.all([
    query<Record<string, unknown>>(`
      SELECT
        (SELECT count(*) FROM documents) AS documents,
        (SELECT count(*) FROM documents WHERE media_type = 'pdf') AS pdfs,
        (SELECT count(*) FROM documents WHERE media_type = 'xlsx') AS spreadsheets,
        (SELECT count(*) FROM documents WHERE media_type = 'mp4') AS videos,
        (SELECT count(*) FROM pages) AS pages,
        (SELECT count(*) FROM pages WHERE extract_method = 'ocr') AS ocr_pages,
        (SELECT count(*) FROM entities) AS entities,
        (SELECT count(*) FROM mentions) AS mentions,
        (SELECT count(*) FROM document_amounts) AS amount_mentions,
        (SELECT count(*) FROM document_amounts WHERE amount_usd IS NOT NULL) AS parsed_amounts,
        (SELECT count(*) FROM entity_matches) AS entity_matches,
        (SELECT count(*) FROM entity_matches WHERE include_in_totals) AS matches_in_totals,
        (SELECT count(*) FROM awards) AS awards,
        (SELECT count(*) FROM subawards) AS subawards,
        (SELECT count(*) FROM document_award_links) AS document_award_links,
        (SELECT version()) AS duckdb_version
    `),
    query<Record<string, unknown>>(`
      WITH ${MATCHED}
      SELECT
        count(*) AS award_count,
        count(DISTINCT a.recipient_key) AS recipient_count,
        sum(a.award_amount) AS obligations,
        sum(a.total_outlays) AS outlays
      FROM awards a
      JOIN matched m USING (recipient_key)
      WHERE m.include_in_totals
    `),
    query<Record<string, unknown>>(`
      WITH ${MATCHED},
      uei_keys AS (
        SELECT a.recipient_key
        FROM awards a
        JOIN matched m USING (recipient_key)
        WHERE m.include_in_totals
          AND a.recipient_uei IS NOT NULL
          AND trim(a.recipient_uei) <> ''
        GROUP BY a.recipient_key
      )
      SELECT sum(y.aggregated_amount) AS spending_over_time
      FROM obligations_by_year y
      JOIN uei_keys USING (recipient_key)
    `),
    query<Record<string, unknown>>(`
      WITH ${MATCHED}
      SELECT
        a.recipient_key,
        arg_max(a.recipient_name, a.award_amount) AS recipient_name,
        arg_max(a.recipient_uei, a.award_amount) AS recipient_uei,
        sum(a.award_amount) AS obligations,
        sum(a.total_outlays) AS outlays,
        count(*) AS award_count,
        max(m.confidence) AS confidence,
        arg_max(m.method, m.confidence) AS method
      FROM awards a
      JOIN matched m USING (recipient_key)
      WHERE m.include_in_totals
      GROUP BY a.recipient_key
      ORDER BY obligations DESC NULLS LAST
      LIMIT 10
    `),
    query<Record<string, unknown>>(`
      SELECT
        count(*) AS checked,
        count(*) FILTER (WHERE amounts_equal) AS amount_matches,
        count(*) FILTER (WHERE outlays_equal) AS outlay_matches
      FROM obligation_checks
    `),
    query<Record<string, unknown>>(`
      SELECT count(*) AS documents
      FROM documents d
      WHERE d.media_type = 'pdf'
        AND d.text_page_count > 0
        AND NOT EXISTS (
          SELECT 1 FROM document_amounts a
          WHERE a.doc_id = d.doc_id AND a.amount_usd IS NOT NULL
        )
    `),
    query<Record<string, unknown>>(`
      SELECT
        coalesce(sum(amount) FILTER (
          WHERE coalesce(amount, 0) > 0 AND upper(coalesce(subaward_id, '')) <> 'VOID'
        ), 0) AS raw_amount,
        coalesce(sum(amount) FILTER (WHERE counts_in_total), 0) AS deduped_amount,
        count(*) FILTER (
          WHERE coalesce(amount, 0) > 0 AND upper(coalesce(subaward_id, '')) <> 'VOID'
        ) AS raw_lines,
        count(*) FILTER (WHERE counts_in_total) AS deduped_lines
      FROM subawards
      WHERE source = 'prime_award_subawards'
    `),
  ]);
  return {
    counts: counts[0] ?? {},
    totals: totals[0] ?? {},
    timeTotals: timeTotals[0] ?? {},
    top,
    checks: checks[0] ?? {},
    filesWithoutAmounts: filesWithoutAmounts[0] ?? {},
    subawardTotals: subawardTotals[0] ?? {},
  };
}

export async function spendingByYear(recipientKey?: string) {
  return query<Record<string, unknown>>(
    `
    WITH ${MATCHED},
    uei_keys AS (
      SELECT a.recipient_key
      FROM awards a
      JOIN matched m USING (recipient_key)
      WHERE m.include_in_totals
        AND a.recipient_uei IS NOT NULL
        AND trim(a.recipient_uei) <> ''
      GROUP BY a.recipient_key
    )
    SELECT
      y.fiscal_year,
      sum(y.aggregated_amount) AS aggregated_amount,
      sum(y.contract_obligations) AS contract_obligations,
      sum(y.grant_obligations) AS grant_obligations,
      sum(y.idv_obligations) AS idv_obligations,
      sum(y.loan_obligations) AS loan_obligations,
      sum(y.direct_obligations) AS direct_obligations,
      sum(y.other_obligations) AS other_obligations
    FROM obligations_by_year y
    JOIN uei_keys USING (recipient_key)
    WHERE $recipient IS NULL OR y.recipient_key = $recipient
    GROUP BY y.fiscal_year
    ORDER BY y.fiscal_year
    `,
    { recipient: recipientKey || null },
  );
}

type PrimeRow = {
  recipient_key: string;
  recipient_name: string;
  office: string | null;
  amount: number | null;
};

export async function sankeyGraph() {
  const primes = await query<PrimeRow>(`
    WITH ${MATCHED}
    SELECT
      a.recipient_key,
      arg_max(a.recipient_name, a.award_amount) AS recipient_name,
      nullif(trim(a.awarding_office), '') AS office,
      sum(a.award_amount) AS amount
    FROM awards a
    JOIN matched m USING (recipient_key)
    WHERE m.include_in_totals AND a.award_amount IS NOT NULL AND a.award_amount > 0
    GROUP BY a.recipient_key, nullif(trim(a.awarding_office), '')
  `);
  const byRecipient = new Map<string, { name: string; amount: number }>();
  for (const row of primes) {
    const current = byRecipient.get(row.recipient_key) ?? { name: row.recipient_name, amount: 0 };
    current.amount += Number(row.amount ?? 0);
    current.name = row.recipient_name || current.name;
    byRecipient.set(row.recipient_key, current);
  }
  const ranked = [...byRecipient.entries()].sort((left, right) => right[1].amount - left[1].amount);
  const topKeys = new Set(ranked.slice(0, 12).map(([key]) => key));
  const nodes: { id: string; label: string }[] = [
    { id: "agency", label: "Agency for International Development" },
  ];
  const links: { source: string; target: string; value: number }[] = [];
  const seen = new Set<string>(["agency"]);
  const addNode = (id: string, label: string) => {
    if (!seen.has(id)) {
      seen.add(id);
      nodes.push({ id, label });
    }
  };
  const officeTotals = new Map<string, number>();
  for (const row of primes) {
    if (!topKeys.has(row.recipient_key) || !row.office) continue;
    officeTotals.set(row.office, (officeTotals.get(row.office) ?? 0) + Number(row.amount ?? 0));
  }
  const topOffices = new Set(
    [...officeTotals.entries()]
      .sort((left, right) => right[1] - left[1])
      .slice(0, 12)
      .map(([office]) => office),
  );
  let otherPrime = 0;
  for (const row of primes) {
    const amount = Number(row.amount ?? 0);
    if (!topKeys.has(row.recipient_key)) {
      otherPrime += amount;
      continue;
    }
    const primeId = `prime:${row.recipient_key}`;
    addNode(primeId, row.recipient_name);
    if (row.office && topOffices.has(row.office)) {
      const officeId = `office:${row.office}`;
      addNode(officeId, row.office);
      links.push({ source: "agency", target: officeId, value: amount });
      links.push({ source: officeId, target: primeId, value: amount });
    } else if (row.office) {
      addNode("office:other", "Other awarding offices");
      links.push({ source: "agency", target: "office:other", value: amount });
      links.push({ source: "office:other", target: primeId, value: amount });
    } else {
      links.push({ source: "agency", target: primeId, value: amount });
    }
  }
  if (otherPrime > 0) {
    addNode("other-primes", `Other matched recipients (${ranked.length - topKeys.size})`);
    links.push({ source: "agency", target: "other-primes", value: otherPrime });
  }

  const keyList = [...topKeys];
  const keySql = keyList.map((key) => `'${key.replaceAll("'", "''")}'`).join(", ");
  const subRows = keyList.length
    ? await query<{ recipient_key: string; subrecipient_name: string; amount: number }>(
        `
        SELECT a.recipient_key, s.subrecipient_name, sum(s.amount) AS amount
        FROM subawards s
        JOIN awards a ON a.generated_internal_id = s.prime_generated_internal_id
        WHERE s.source = 'prime_award_subawards'
          AND s.counts_in_total
          AND a.recipient_key IN (${keySql})
        GROUP BY 1, 2
        `,
      )
    : [];

  const subTotals = new Map<string, number>();
  for (const row of subRows) {
    const name = row.subrecipient_name || "Unnamed subrecipient";
    subTotals.set(name, (subTotals.get(name) ?? 0) + Number(row.amount));
  }
  const topSubs = new Set(
    [...subTotals.entries()]
      .sort((left, right) => right[1] - left[1])
      .slice(0, 12)
      .map(([name]) => name),
  );
  let otherSub = 0;
  const primeSubSum = new Map<string, number>();
  for (const row of subRows) {
    const amount = Number(row.amount);
    const name = row.subrecipient_name || "Unnamed subrecipient";
    primeSubSum.set(row.recipient_key, (primeSubSum.get(row.recipient_key) ?? 0) + amount);
    if (!topSubs.has(name)) {
      otherSub += amount;
      continue;
    }
    const subId = `sub:${name}`;
    addNode(subId, name);
    links.push({ source: `prime:${row.recipient_key}`, target: subId, value: amount });
  }
  if (otherSub > 0) {
    addNode("other-subs", "Other subrecipients");
    for (const row of subRows) {
      const name = row.subrecipient_name || "Unnamed subrecipient";
      if (topSubs.has(name)) continue;
      links.push({
        source: `prime:${row.recipient_key}`,
        target: "other-subs",
        value: Number(row.amount),
      });
    }
  }

  const omitted = keyList.length
    ? await query<{ lines: number; amount: number }>(
        `
        SELECT count(*) AS lines, coalesce(sum(s.amount), 0) AS amount
        FROM subawards s
        JOIN awards a ON a.generated_internal_id = s.prime_generated_internal_id
        WHERE s.source = 'prime_award_subawards'
          AND a.recipient_key IN (${keySql})
          AND (coalesce(s.amount, 0) = 0 OR upper(coalesce(s.subaward_id, '')) = 'VOID')
        `,
      )
    : [{ lines: 0, amount: 0 }];

  const remainders = keyList.length
    ? await query<{
        recipient_key: string;
        award_amount: number;
        sub_amount: number;
        void_amount: number;
        complete: boolean;
      }>(
        `
        WITH keys AS (
          SELECT unnest([${keySql}]) AS recipient_key
        )
        SELECT
          a.recipient_key,
          sum(a.award_amount) AS award_amount,
          coalesce(sum(sub.positive_amount), 0) AS sub_amount,
          coalesce(sum(sub.void_amount), 0) AS void_amount,
          bool_and(coalesce(f.complete, false)) AS complete
        FROM awards a
        JOIN keys ON keys.recipient_key = a.recipient_key
        LEFT JOIN subaward_fetches f ON f.generated_internal_id = a.generated_internal_id
        LEFT JOIN (
          SELECT prime_generated_internal_id,
                 sum(amount) FILTER (WHERE counts_in_total) AS positive_amount,
                 sum(amount) FILTER (WHERE upper(coalesce(subaward_id, '')) = 'VOID' AND amount > 0) AS void_amount
          FROM subawards
          WHERE source = 'prime_award_subawards'
          GROUP BY 1
        ) sub ON sub.prime_generated_internal_id = a.generated_internal_id
        WHERE a.award_amount IS NOT NULL
        GROUP BY a.recipient_key
        `,
      )
    : [];

  let remainderTotal = 0;
  let unbalanced = 0;
  let incomplete = 0;
  for (const row of remainders) {
    if (!row.complete) {
      incomplete += 1;
      continue;
    }
    if (Number(row.void_amount) > 0) continue;
    const gap = Number(row.award_amount) - Number(row.sub_amount);
    if (gap < 0) {
      unbalanced += 1;
      continue;
    }
    if (gap === 0) continue;
    remainderTotal += gap;
    links.push({ source: `prime:${row.recipient_key}`, target: "remainder", value: gap });
  }
  if (remainderTotal > 0) {
    addNode("remainder", "No positive subaward line");
  }

  const combined = new Map<string, number>();
  for (const link of links) {
    if (link.value <= 0) continue;
    const key = `${link.source}\0${link.target}`;
    combined.set(key, (combined.get(key) ?? 0) + link.value);
  }
  const combinedLinks = [...combined.entries()].map(([key, value]) => {
    const [source, target] = key.split("\0");
    return { source, target, value };
  });
  const used = new Set(combinedLinks.flatMap((link) => [link.source, link.target]));
  return {
    nodes: nodes.filter((node) => used.has(node.id)),
    links: combinedLinks,
    omittedLines: Number(omitted[0]?.lines ?? 0),
    omittedAmount: Number(omitted[0]?.amount ?? 0),
    otherPrimeCount: Math.max(ranked.length - topKeys.size, 0),
    incomplete,
    unbalanced,
    topCount: topKeys.size,
  };
}

export async function listAwards(filters: Filters, limit = 500) {
  return query<Record<string, unknown>>(
    `
    WITH ${MATCHED}
    SELECT
      a.generated_internal_id,
      a.award_id,
      a.recipient_name,
      a.recipient_uei,
      a.recipient_key,
      a.award_amount,
      a.total_outlays,
      a.award_amount_field,
      a.description,
      a.award_type,
      a.award_type_group,
      a.awarding_office,
      a.awarding_sub_agency,
      a.base_obligation_date,
      a.fiscal_year,
      a.place_country_code,
      a.place_country_name,
      a.cfda_number,
      a.usaid_role,
      a.source_url,
      a.quality_flags,
      a.total_obligation,
      a.subaward_counted,
      a.base_and_all_options,
      m.confidence,
      m.method,
      m.include_in_totals
    FROM awards a
    JOIN matched m USING (recipient_key)
    WHERE m.include_in_totals
      AND ${AWARD_PREDICATE}
    ORDER BY a.award_amount DESC NULLS LAST
    LIMIT ${Math.max(1, Math.min(5000, Math.floor(limit)))}
    `,
    paramsFor(filters),
  );
}

export async function listRecipients(filters: Filters, limit = 500) {
  return query<Record<string, unknown>>(
    `
    WITH ${MATCHED},
    scoped AS (
      SELECT DISTINCT a.recipient_key
      FROM awards a
      JOIN matched m USING (recipient_key)
      WHERE m.include_in_totals
        AND ${AWARD_PREDICATE}
    ),
    docs AS (
      SELECT em.recipient_key, count(DISTINCT m.doc_id) AS documents
      FROM entity_matches em
      JOIN mentions m ON m.entity_id = em.entity_id
      GROUP BY 1
    )
    SELECT
      a.recipient_key,
      arg_max(a.recipient_name, a.award_amount) AS recipient_name,
      arg_max(a.recipient_uei, a.award_amount) AS recipient_uei,
      sum(a.award_amount) AS obligations,
      sum(a.total_outlays) AS outlays,
      count(*) AS award_count,
      max(m.confidence) AS confidence,
      arg_max(m.method, m.confidence) AS method,
      coalesce(max(docs.documents), 0) AS documents
    FROM awards a
    JOIN matched m USING (recipient_key)
    JOIN scoped s USING (recipient_key)
    LEFT JOIN docs USING (recipient_key)
    GROUP BY a.recipient_key
    ORDER BY obligations DESC NULLS LAST
    LIMIT ${Math.max(1, Math.min(5000, Math.floor(limit)))}
    `,
    paramsFor(filters),
  );
}

export async function dataNotes() {
  const [flags, reconciliation, maskedSubs] = await Promise.all([
    query<Record<string, unknown>>(`
      WITH ${MATCHED}
      SELECT
        count(*) AS awards,
        count(*) FILTER (WHERE a.quality_flags LIKE '%pre2017_outlay%') AS pre2017_outlay,
        count(*) FILTER (WHERE a.quality_flags LIKE '%obligation_gap%') AS obligation_gap,
        count(*) FILTER (WHERE a.quality_flags LIKE '%negative_outlay%') AS negative_outlay,
        count(*) FILTER (WHERE a.quality_flags LIKE '%subaward_exceeds%') AS subaward_exceeds,
        count(*) FILTER (WHERE a.quality_flags LIKE '%masked%') AS masked,
        coalesce(sum(a.award_amount) FILTER (WHERE a.quality_flags LIKE '%pre2017_outlay%'), 0) AS pre2017_amount,
        coalesce(sum(a.total_outlays) FILTER (WHERE a.quality_flags LIKE '%negative_outlay%'), 0) AS negative_outlay_amount,
        coalesce(sum(a.subaward_counted) FILTER (WHERE a.quality_flags LIKE '%subaward_exceeds%'), 0) AS exceeds_subawards,
        coalesce(sum(a.award_amount) FILTER (WHERE a.quality_flags LIKE '%subaward_exceeds%'), 0) AS exceeds_primes
      FROM awards a
      JOIN matched m USING (recipient_key)
      WHERE m.include_in_totals
    `),
    query<Record<string, unknown>>(`
      SELECT
        scope, recipient_key, recipient_name, metric,
        explorer_amount, usaspending_amount, difference, difference_pct,
        within_tolerance, reason
      FROM reconciliation
      ORDER BY
        CASE scope WHEN 'overview' THEN 0 ELSE 1 END,
        recipient_name,
        metric
    `),
    query<Record<string, unknown>>(`
      SELECT
        count(*) AS lines,
        count(*) FILTER (WHERE counts_in_total) AS counted_lines,
        coalesce(sum(amount) FILTER (WHERE counts_in_total), 0) AS counted_amount
      FROM subawards
      WHERE source = 'prime_award_subawards'
        AND (
          upper(subrecipient_name) LIKE '%MISCELLANEOUS FOREIGN AWARDEE%'
          OR upper(subrecipient_name) LIKE '%DOMESTIC AWARDEE%'
          OR upper(subrecipient_name) LIKE '%FOREIGN AWARDEES (UNDISCLOSED)%'
          OR upper(subrecipient_name) LIKE '%MULTIPLE RECIPIENTS%'
        )
    `),
  ]);
  return { flags: flags[0] ?? {}, reconciliation, maskedSubs: maskedSubs[0] ?? {} };
}

export async function awardingOffices() {
  const [rows, coverage] = await Promise.all([
    query<{ office: string; awards: number; recipients: number; amount: number }>(`
      WITH ${MATCHED}
      SELECT
        nullif(trim(a.awarding_office), '') AS office,
        count(*) AS awards,
        count(DISTINCT a.recipient_key) AS recipients,
        sum(a.award_amount) AS amount
      FROM awards a
      JOIN matched m USING (recipient_key)
      WHERE m.include_in_totals
        AND nullif(trim(a.awarding_office), '') IS NOT NULL
      GROUP BY 1
      ORDER BY 4 DESC NULLS LAST
    `),
    query<{ awards: number; with_office: number }>(`
      WITH ${MATCHED}
      SELECT
        count(*) AS awards,
        count(nullif(trim(a.awarding_office), '')) AS with_office
      FROM awards a
      JOIN matched m USING (recipient_key)
      WHERE m.include_in_totals
    `),
  ]);
  return { rows, coverage: coverage[0] ?? { awards: 0, with_office: 0 } };
}

export async function filterOptions(): Promise<{
  years: FilterOption[];
  countries: FilterOption[];
  docCountries: FilterOption[];
  recipients: FilterOption[];
  programs: FilterOption[];
  awardTypes: FilterOption[];
  documents: FilterOption[];
  offices: FilterOption[];
}> {
  const [years, countries, docCountries, recipients, programs, awardTypes, documents, offices] = await Promise.all([
    query<{ fiscal_year: number }>(`
      SELECT DISTINCT fiscal_year FROM awards
      WHERE fiscal_year IS NOT NULL
      ORDER BY fiscal_year DESC
    `),
    query<{ code: string; name: string | null }>(`
      SELECT place_country_code AS code, any_value(place_country_name) AS name
      FROM awards
      WHERE place_country_code IS NOT NULL
      GROUP BY 1
      ORDER BY 2 NULLS LAST, 1
    `),
    query<{ entity_id: string; name: string; ambiguous: boolean }>(`
      SELECT e.entity_id, e.name, bool_and(m.ambiguous) AS ambiguous
      FROM entities e
      JOIN mentions m USING (entity_id)
      WHERE e.entity_type = 'country'
      GROUP BY 1, 2
      ORDER BY 2
    `),
    query<{ recipient_key: string; recipient_name: string }>(`
      WITH ${MATCHED}
      SELECT a.recipient_key, arg_max(a.recipient_name, a.award_amount) AS recipient_name
      FROM awards a
      JOIN matched m USING (recipient_key)
      WHERE m.include_in_totals
      GROUP BY a.recipient_key
      ORDER BY recipient_name
    `),
    query<{ entity_id: string; name: string }>(`
      SELECT entity_id, name FROM entities WHERE entity_type = 'program' ORDER BY name
    `),
    query<{ award_type_group: string }>(`
      SELECT DISTINCT award_type_group FROM awards WHERE award_type_group IS NOT NULL ORDER BY 1
    `),
    query<{ doc_id: string; title: string }>(`
      SELECT doc_id, title FROM documents ORDER BY release_ordinal
    `),
    query<{ office: string; awards: number }>(`
      SELECT nullif(trim(awarding_office), '') AS office, count(*) AS awards
      FROM awards
      WHERE nullif(trim(awarding_office), '') IS NOT NULL
      GROUP BY 1
      ORDER BY 2 DESC, 1
    `),
  ]);
  return {
    years: years.map((row) => ({ value: String(row.fiscal_year), label: String(row.fiscal_year) })),
    countries: countries.map((row) => ({
      value: row.code,
      label: row.name ? `${row.name} (${row.code})` : row.code,
    })),
    docCountries: docCountries.map((row) => ({
      value: row.entity_id,
      label: row.ambiguous ? `${row.name} (ambiguous name)` : row.name,
    })),
    recipients: recipients.map((row) => ({ value: row.recipient_key, label: row.recipient_name })),
    programs: programs.map((row) => ({ value: row.entity_id, label: row.name })),
    awardTypes: awardTypes.map((row) => ({ value: row.award_type_group, label: row.award_type_group })),
    documents: documents.map((row) => ({ value: row.doc_id, label: row.title })),
    offices: offices.map((row) => ({ value: row.office, label: `${row.office} (${row.awards})` })),
  };
}

export async function recipientProfile(recipientKey: string) {
  const matches = await query<Record<string, unknown>>(
    `SELECT * FROM entity_matches WHERE recipient_key = $key`,
    { key: recipientKey },
  );
  if (!matches.length) return null;
  const [awards, spending, outgoing, incoming, mentions, amounts, yearly, outgoingTotals, siblings] = await Promise.all([
    query<Record<string, unknown>>(
      `
      SELECT * FROM awards
      WHERE recipient_key = $key
      ORDER BY award_amount DESC NULLS LAST
      `,
      { key: recipientKey },
    ),
    query<Record<string, unknown>>(
      `
      SELECT * FROM obligations_by_year
      WHERE recipient_key = $key
      ORDER BY fiscal_year
      `,
      { key: recipientKey },
    ),
    query<Record<string, unknown>>(
      `
      SELECT s.*
      FROM subawards s
      JOIN awards a ON a.generated_internal_id = s.prime_generated_internal_id
      WHERE a.recipient_key = $key AND s.source = 'prime_award_subawards'
      ORDER BY s.amount DESC NULLS LAST
      LIMIT 200
      `,
      { key: recipientKey },
    ),
    query<Record<string, unknown>>(
      `
      SELECT s.*
      FROM subawards s
      WHERE s.source = 'subrecipient_search'
        AND upper(s.subrecipient_name) IN (
          SELECT upper(recipient_name) FROM entity_matches WHERE recipient_key = $key
        )
      ORDER BY s.amount DESC NULLS LAST
      LIMIT 200
      `,
      { key: recipientKey },
    ),
    query<Record<string, unknown>>(
      `
      SELECT
        m.quote, m.page_number, m.sheet_name, m.row_number, m.extractor,
        d.doc_id, d.title, d.source_url, d.filename, e.name AS entity_name
      FROM entity_matches em
      JOIN mentions m ON m.entity_id = em.entity_id
      JOIN documents d ON d.doc_id = m.doc_id
      JOIN entities e ON e.entity_id = em.entity_id
      WHERE em.recipient_key = $key
      ORDER BY d.release_ordinal, m.page_number NULLS LAST, m.row_number NULLS LAST
      LIMIT 80
      `,
      { key: recipientKey },
    ),
    query<Record<string, unknown>>(
      `
      SELECT DISTINCT da.raw_text, da.amount_usd, da.qualifier, da.quote,
             da.page_number, da.sheet_name, da.row_number, d.doc_id, d.title
      FROM entity_matches em
      JOIN mentions m ON m.entity_id = em.entity_id
      JOIN document_amounts da
        ON da.doc_id = m.doc_id
       AND da.page_number IS NOT DISTINCT FROM m.page_number
       AND da.sheet_name IS NOT DISTINCT FROM m.sheet_name
       AND da.row_number IS NOT DISTINCT FROM m.row_number
      JOIN documents d ON d.doc_id = da.doc_id
      WHERE em.recipient_key = $key
      LIMIT 40
      `,
      { key: recipientKey },
    ),
    spendingByYear(recipientKey),
    query<Record<string, unknown>>(
      `
      SELECT
        coalesce(sum(s.amount) FILTER (
          WHERE coalesce(s.amount, 0) > 0 AND upper(coalesce(s.subaward_id, '')) <> 'VOID'
        ), 0) AS raw_amount,
        coalesce(sum(s.amount) FILTER (WHERE s.counts_in_total), 0) AS deduped_amount,
        count(*) FILTER (
          WHERE coalesce(s.amount, 0) > 0 AND upper(coalesce(s.subaward_id, '')) <> 'VOID'
        ) AS raw_lines,
        count(*) FILTER (WHERE s.counts_in_total) AS deduped_lines
      FROM subawards s
      JOIN awards a ON a.generated_internal_id = s.prime_generated_internal_id
      WHERE a.recipient_key = $key AND s.source = 'prime_award_subawards'
      `,
      { key: recipientKey },
    ),
    query<Record<string, unknown>>(
      `
      WITH keys AS (
          SELECT recipient_key
          FROM entity_matches
          WHERE include_in_totals
            AND entity_id IN (
              SELECT entity_id FROM entity_matches WHERE recipient_key = $key
            )
      )
      SELECT
          a.recipient_key,
          arg_max(a.recipient_name, a.award_amount) AS recipient_name,
          arg_max(a.recipient_uei, a.award_amount) AS recipient_uei,
          sum(a.award_amount) AS award_amount,
          count(*) AS awards
      FROM awards a
      JOIN keys USING (recipient_key)
      GROUP BY a.recipient_key
      ORDER BY award_amount DESC NULLS LAST
      `,
      { key: recipientKey },
    ),
  ]);
  return {
    matches,
    awards,
    spending,
    outgoing,
    incoming,
    mentions,
    amounts,
    yearly,
    outgoingTotals: outgoingTotals[0] ?? {},
    siblings,
  };
}

export async function listDocuments(term: string) {
  const pattern = term ? likePattern(term) : null;
  return query<Record<string, unknown>>(
    `
    SELECT
      d.doc_id, d.release_ordinal, d.title, d.publisher_category, d.media_type,
      d.source_url, d.filename, d.page_count, d.text_page_count, d.download_status,
      d.prefix_ok, d.byte_size,
      (SELECT count(*) FROM mentions m WHERE m.doc_id = d.doc_id) AS mentions,
      (SELECT count(*) FROM document_amounts a WHERE a.doc_id = d.doc_id AND a.amount_usd IS NOT NULL) AS parsed_amounts
    FROM documents d
    WHERE $q IS NULL
       OR d.title ILIKE $q ESCAPE '!'
       OR d.filename ILIKE $q ESCAPE '!'
       OR EXISTS (
         SELECT 1 FROM pages p
         WHERE p.doc_id = d.doc_id AND p.text ILIKE $q ESCAPE '!'
       )
    ORDER BY d.release_ordinal
    LIMIT 300
    `,
    { q: pattern },
  );
}

export async function documentDetail(docId: string) {
  const docs = await query<Record<string, unknown>>(
    `SELECT * FROM documents WHERE doc_id = $id`,
    { id: docId },
  );
  if (!docs.length) return null;
  const [pages, mentions, amounts, links] = await Promise.all([
    query<Record<string, unknown>>(
      `
      SELECT page_number, sheet_name, text, char_count, extract_method, extract_error
      FROM pages WHERE doc_id = $id
      ORDER BY page_number NULLS LAST, sheet_name
      `,
      { id: docId },
    ),
    query<Record<string, unknown>>(
      `
      SELECT m.quote, m.page_number, m.sheet_name, m.row_number, m.extractor, m.ambiguous,
             e.entity_id, e.name, e.entity_type, e.kind
      FROM mentions m
      JOIN entities e USING (entity_id)
      WHERE m.doc_id = $id
      ORDER BY m.page_number NULLS LAST, m.char_start NULLS LAST
      LIMIT 400
      `,
      { id: docId },
    ),
    query<Record<string, unknown>>(
      `
      SELECT raw_text, amount_usd, qualifier, parse_method, quote, page_number, sheet_name, row_number
      FROM document_amounts WHERE doc_id = $id
      ORDER BY page_number NULLS LAST, row_number NULLS LAST
      `,
      { id: docId },
    ),
    query<Record<string, unknown>>(
      `
      SELECT l.page_number, l.identifier_type, l.confidence, l.quote, l.method,
             l.generated_internal_id, l.recipient_uei, a.award_id, a.recipient_name, a.source_url
      FROM document_award_links l
      LEFT JOIN awards a ON a.generated_internal_id = l.generated_internal_id
      WHERE l.doc_id = $id
      `,
      { id: docId },
    ),
  ]);
  return { document: docs[0], pages, mentions, amounts, links };
}

export async function networkGraph() {
  const edges = await query<{
    source_id: string;
    source_name: string;
    source_kind: string;
    target_id: string;
    target_name: string;
    target_kind: string;
    docs: number;
  }>(`
    WITH base AS (
      SELECT e.entity_id, e.name, e.kind,
             count(DISTINCT m.doc_id) AS docs,
             bool_or(m.extractor IN ('gazetteer', 'person_pattern')) AS curated
      FROM entities e
      JOIN mentions m USING (entity_id)
      WHERE e.entity_type IN ('organization', 'person')
        AND e.kind NOT IN ('office')
        AND coalesce(m.ambiguous, false) = false
      GROUP BY 1, 2, 3
    ),
    chosen AS (
      SELECT * FROM base
      WHERE (curated AND docs >= 1) OR ((NOT curated) AND docs >= 3)
      ORDER BY docs DESC
      LIMIT 70
    )
    SELECT
      a.entity_id AS source_id,
      ca.name AS source_name,
      ca.kind AS source_kind,
      b.entity_id AS target_id,
      cb.name AS target_name,
      cb.kind AS target_kind,
      count(DISTINCT a.doc_id) AS docs
    FROM mentions a
    JOIN mentions b ON a.doc_id = b.doc_id AND a.entity_id < b.entity_id
    JOIN chosen ca ON ca.entity_id = a.entity_id
    JOIN chosen cb ON cb.entity_id = b.entity_id
    GROUP BY a.entity_id, ca.name, ca.kind, b.entity_id, cb.name, cb.kind
    ORDER BY docs DESC
    LIMIT 180
  `);
  const nodes = new Map<string, { id: string; label: string; kind: string }>();
  for (const edge of edges) {
    nodes.set(edge.source_id, { id: edge.source_id, label: edge.source_name, kind: edge.source_kind });
    nodes.set(edge.target_id, { id: edge.target_id, label: edge.target_name, kind: edge.target_kind });
  }
  return {
    nodes: [...nodes.values()],
    links: edges.map((edge) => ({
      source: edge.source_id,
      target: edge.target_id,
      docs: Number(edge.docs),
    })),
  };
}

export async function aboutBundle() {
  const [run, notes, checks] = await Promise.all([
    query<Record<string, unknown>>(`
      SELECT run_id, started_at, finished_at, duckdb_version, index_url, index_fetched_at,
             index_sha256, publisher_notice, zip_url, record_count
      FROM ingest_runs
      ORDER BY started_at DESC
      LIMIT 1
    `),
    query<Record<string, unknown>>(`SELECT topic, note FROM source_notes ORDER BY topic`),
    query<Record<string, unknown>>(`
      SELECT generated_internal_id, award_amount, detail_total_obligation, search_outlays,
             detail_total_outlay, amounts_equal, outlays_equal
      FROM obligation_checks
      ORDER BY award_amount DESC NULLS LAST
    `),
  ]);
  return { run: run[0] ?? null, notes, checks };
}

export async function exportView(view: string, filters: Filters) {
  if (view === "awards") return listAwards(filters, 5000);
  if (view === "recipients") return listRecipients(filters, 5000);
  if (view === "documents") return listDocuments(filters.q);
  if (view === "spending") return spendingByYear(filters.recipient || undefined);
  if (view === "network") {
    const graph = await networkGraph();
    return graph.links.map((link) => ({
      source: link.source,
      target: link.target,
      documents: link.docs,
    }));
  }
  throw new Error("Unknown export.");
}
