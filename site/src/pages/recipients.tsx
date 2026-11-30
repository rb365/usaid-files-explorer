import { Link, useParams, useSearchParams } from "react-router-dom";
import { TimeChart } from "../components/charts";
import { FilterBar } from "../components/filters";
import { Failure, Loading } from "../components/shell";
import { CsvButton, MatchBadge, Table, Td, Th } from "../components/ui";
import { readFilters } from "../lib/filters";
import { asNumber, formatNumber, formatUsd, formatWhen, maskedRecipient, qualityFlagLabels, usaspendingRecipient } from "../lib/format";
import { filterOptions, listRecipients, recipientProfile } from "../lib/queries";
import { useAsync } from "../lib/use-async";

export function RecipientsPage() {
  const [params] = useSearchParams();
  const filters = readFilters(Object.fromEntries(params.entries()));
  const state = useAsync(async () => {
    const [rows, options] = await Promise.all([listRecipients(filters), filterOptions()]);
    return { rows, options };
  }, [params.toString()]);
  if (state.loading) return <Loading label="Loading recipients…" />;
  if (state.error || !state.data) return <Failure message={state.error ?? "Recipients could not be loaded."} />;
  const { rows, options } = state.data;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-heading text-3xl">Recipients</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Each row is one USAspending recipient whose name matched a name in the files at confidence 0.85 or higher. Document counts are files that mention the matched name. They do not itemize the obligations.
          </p>
        </div>
        <CsvButton filename="recipients.csv" rows={rows} />
      </div>
      <FilterBar action={`${import.meta.env.BASE_URL}recipients`} filters={filters} options={options} />
      {!rows.length ? <p className="text-sm text-muted-foreground">No recipients match these filters.</p> : null}
      <Table>
        <thead>
          <tr>
            <Th>Recipient</Th>
            <Th>Award Amount</Th>
            <Th>Total Outlays</Th>
            <Th>Awards</Th>
            <Th>Files</Th>
            <Th>Match</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={String(row.recipient_key)}>
              <Td>
                <Link to={`/recipients/${encodeURIComponent(String(row.recipient_key))}`} className="underline-offset-4 hover:underline">
                  {String(row.recipient_name)}
                </Link>
              </Td>
              <Td>{formatUsd(row.obligations)}</Td>
              <Td>{formatUsd(row.outlays)}</Td>
              <Td>{formatNumber(row.award_count)}</Td>
              <Td>{formatNumber(row.documents)}</Td>
              <Td>
                <MatchBadge confidence={row.confidence} method={row.method} />
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

export function RecipientPage() {
  const params = useParams();
  const key = decodeURIComponent(params.id ?? "");
  const state = useAsync(() => recipientProfile(key), [key]);
  if (state.loading) return <Loading label="Loading this recipient…" />;
  if (state.error) return <Failure message={state.error} />;
  const profile = state.data;
  if (!profile) return <Failure message="That recipient key is not in the match table." />;
  const included = profile.matches.some((match) => match.include_in_totals);
  const name = String(profile.awards[0]?.recipient_name ?? profile.matches[0]?.recipient_name ?? key);
  const uei = profile.awards.find((award) => award.recipient_uei)?.recipient_uei ?? profile.matches[0]?.recipient_uei;
  const ueiLink = usaspendingRecipient(uei);
  const obligations = profile.awards.reduce((sum, award) => sum + (asNumber(award.award_amount) ?? 0), 0);
  const outlays = profile.awards.reduce((sum, award) => sum + (asNumber(award.total_outlays) ?? 0), 0);
  const overTime = profile.yearly.reduce((sum, row) => sum + (asNumber(row.aggregated_amount) ?? 0), 0);
  return (
    <div className="flex flex-col gap-8">
      <section>
        <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">Recipient</p>
        <h1 className="font-heading text-4xl">{name}</h1>
        <div className="mt-3 flex flex-wrap gap-2">
          {profile.matches.map((match) => (
            <MatchBadge key={String(match.match_id)} confidence={match.confidence} method={match.method} />
          ))}
        </div>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
          {String(profile.matches[0]?.evidence ?? "")} Files that mention the matched name are listed below. Those mentions do not itemize these obligations.
        </p>
        {ueiLink ? (
          <a href={ueiLink} className="mt-2 inline-block text-sm text-primary underline-offset-4 hover:underline">
            USAspending recipient {String(uei)}
          </a>
        ) : null}
        {profile.siblings.length > 1 ? (
          <div className="mt-3 max-w-3xl rounded-lg border border-border bg-card px-3 py-2">
            <p>
              This file name matches {formatNumber(profile.siblings.length)} USAspending registrations. Each UEI is listed on its own, and each is included in the overview. Together they are {formatUsd(profile.siblings.reduce((sum, row) => sum + (asNumber(row.award_amount) ?? 0), 0))}.
            </p>
            <ul className="mt-2 flex flex-col gap-1">
              {profile.siblings.map((row) => (
                <li key={String(row.recipient_key)}>
                  <Link to={`/recipients/${encodeURIComponent(String(row.recipient_key))}`} className="underline-offset-4 hover:underline">
                    {String(row.recipient_name)}
                  </Link>
                  {" · "}
                  {row.recipient_uei ? `UEI ${String(row.recipient_uei)}` : "no UEI on the award"}
                  {" · "}
                  {formatUsd(row.award_amount)}
                  {" · "}
                  {formatNumber(row.awards)} awards
                </li>
              ))}
            </ul>
            {profile.siblings.some((row) => String(row.recipient_uei) === "HHNXTKC5P8N9") ? (
              <p className="mt-2 text-muted-foreground">
                Family Health International (FHI), UEI HHNXTKC5P8N9, stays on its own row. USAspending lists that exact name as an alternate name on UEI VRAASTY11EA3, and the SAM parent path for HHNXTKC5P8N9 is VRAASTY11EA3. The dollars stay on the UEI that received them. The combined figure above is the two registrations together.
              </p>
            ) : null}
          </div>
        ) : null}
        {!included ? (
          <p className="mt-3 rounded-md bg-[#f6e6e1] px-3 py-2 text-sm text-[#8d3f2b]">This match is stored as a candidate and is excluded from overview totals.</p>
        ) : null}
      </section>
      <section className="grid gap-3 md:grid-cols-3">
        <article className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-xs text-muted-foreground">Sum of Award Amount</p>
          <p className="font-heading text-3xl">{formatUsd(obligations)}</p>
          <p className="mt-1 text-xs text-muted-foreground">{profile.awards.length} prime awards in this database</p>
        </article>
        <article className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-xs text-muted-foreground">Sum of Total Outlays</p>
          <p className="font-heading text-3xl">{formatUsd(outlays)}</p>
        </article>
        <article className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-xs text-muted-foreground">Sum of spending_over_time</p>
          <p className="font-heading text-3xl">{formatUsd(overTime)}</p>
          <p className="mt-1 text-xs text-muted-foreground">Awarding-agency USAID aggregate. Not reconciled to Award Amount.</p>
        </article>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl">Spending by fiscal year</h2>
        <TimeChart rows={profile.yearly} />
      </section>
      <section className="flex flex-col gap-3">
        <div className="flex items-end justify-between">
          <h2 className="font-heading text-2xl">Prime awards</h2>
          <CsvButton filename="recipient-awards.csv" rows={profile.awards} />
        </div>
        <Table>
          <thead>
            <tr>
              <Th>Award</Th>
              <Th>Award Amount</Th>
              <Th>Total Outlays</Th>
              <Th>Awarding office</Th>
              <Th>FY</Th>
              <Th>Place</Th>
              <Th>Notes</Th>
            </tr>
          </thead>
          <tbody>
            {profile.awards.map((award) => (
              <tr key={String(award.generated_internal_id)}>
                <Td>
                  <a href={String(award.source_url)} className="underline-offset-4 hover:underline">
                    {String(award.award_id)}
                  </a>
                  <span className="mt-1 line-clamp-3 block max-w-md text-xs text-muted-foreground">{String(award.description ?? "")}</span>
                </Td>
                <Td>{formatUsd(award.award_amount)}</Td>
                <Td>{formatUsd(award.total_outlays)}</Td>
                <Td>{String(award.awarding_office ?? "—")}</Td>
                <Td>{award.fiscal_year ? String(award.fiscal_year) : "—"}</Td>
                <Td>{String(award.place_country_name ?? "—")}</Td>
                <Td>{qualityFlagLabels(award.quality_flags).join("; ") || "—"}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>
      <SubawardList
        title="Subawards under these prime awards"
        rows={profile.outgoing}
        rawAmount={profile.outgoingTotals.raw_amount}
        dedupedAmount={profile.outgoingTotals.deduped_amount}
        rawLines={profile.outgoingTotals.raw_lines}
        dedupedLines={profile.outgoingTotals.deduped_lines}
      />
      <SubawardList title="Awards where this name is the sub-awardee" rows={profile.incoming} />
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl">Files that name this recipient</h2>
        {!profile.mentions.length ? <p className="text-sm text-muted-foreground">No extracted mention was stored for the matched entity.</p> : null}
        <ul className="flex flex-col gap-3">
          {profile.mentions.map((mention, index) => (
            <li key={index} className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
              <Link to={`/documents/${mention.doc_id}${mention.page_number ? `#p-${mention.page_number}` : ""}`} className="text-sm font-medium underline-offset-4 hover:underline">
                {String(mention.title)}
                {mention.page_number ? `, page ${mention.page_number}` : ""}
              </Link>
              <p className="mt-2 text-sm leading-6 text-[#8d3f2b]">“{String(mention.quote)}”</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Extractor {String(mention.extractor)} · entity {String(mention.entity_name)}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl">Dollar figures on the same page</h2>
        <p className="text-xs leading-5 text-muted-foreground">
          These amounts were parsed from a page or cell that also contains the matched name. They are document statements. They are not added to Award Amount.
        </p>
        {!profile.amounts.length ? <p className="text-sm text-muted-foreground">No parsed dollar amount shares a page with these mentions.</p> : null}
        <ul className="flex flex-col gap-2 text-sm">
          {profile.amounts.map((amount, index) => (
            <li key={index}>
              <Link to={`/documents/${amount.doc_id}${amount.page_number ? `#p-${amount.page_number}` : ""}`} className="underline-offset-4 hover:underline">
                {String(amount.title)}
              </Link>
              <span className="ml-2 text-[#8d3f2b]">
                {String(amount.raw_text)}
                {amount.qualifier ? ` (${String(amount.qualifier)})` : ""}
                {amount.amount_usd !== null ? ` · parsed ${formatUsd(amount.amount_usd)}` : " · not parsed"}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function dedupeLabel(status: unknown): string {
  switch (status) {
    case "counted":
      return "Counted";
    case "older_revision":
      return "Older report";
    case "exact_duplicate":
      return "Exact duplicate";
    case "excluded":
      return "Omitted";
    case "ignored_zero":
      return "Zero report";
    case "subrecipient_search":
      return "Subrecipient search";
    default:
      return "—";
  }
}

function SubawardList({
  title,
  rows,
  rawAmount,
  dedupedAmount,
  rawLines,
  dedupedLines,
}: {
  title: string;
  rows: Record<string, unknown>[];
  rawAmount?: unknown;
  dedupedAmount?: unknown;
  rawLines?: unknown;
  dedupedLines?: unknown;
}) {
  const showCompare = rawAmount !== undefined && dedupedAmount !== undefined;
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-end justify-between">
        <h2 className="font-heading text-2xl">{title}</h2>
        <CsvButton filename="subawards.csv" rows={rows} />
      </div>
      {showCompare ? (
        <p className="text-xs leading-5 text-muted-foreground">
          Positive lines sum to {formatUsd(rawAmount)} as filed ({formatNumber(rawLines)} lines) and {formatUsd(dedupedAmount)} after the cumulative-or-incremental rule ({formatNumber(dedupedLines)} lines). A later report replaces the total when it restates it. A smaller or negative amount is added. A zero does not erase the subaward. The table lists the largest stored lines, including reports that are not counted.
        </p>
      ) : null}
      {!rows.length ? <p className="text-sm text-muted-foreground">No rows in this set.</p> : null}
      {rows.length ? (
        <Table>
          <thead>
            <tr>
              <Th>Subrecipient</Th>
              <Th>Amount</Th>
              <Th>Date</Th>
              <Th>ID</Th>
              <Th>In the total</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index}>
                <Td>
                  {String(row.subrecipient_name ?? "—")}
                  {maskedRecipient(row.subrecipient_name) ? " · masked" : ""}
                </Td>
                <Td>{formatUsd(row.amount)}</Td>
                <Td>{formatWhen(row.action_date)}</Td>
                <Td>{String(row.subaward_id ?? "—")}</Td>
                <Td>{dedupeLabel(row.dedupe_status)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : null}
    </section>
  );
}
