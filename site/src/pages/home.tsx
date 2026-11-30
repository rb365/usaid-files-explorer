import { Link } from "react-router-dom";
import { SankeyChart, TimeChart } from "../components/charts";
import { Failure, Loading } from "../components/shell";
import { CsvButton, MatchBadge, Table, Td, Th } from "../components/ui";
import { asNumber, formatNumber, formatUsd, usaspendingRecipient } from "../lib/format";
import { awardingOffices, overview, sankeyGraph, spendingByYear } from "../lib/queries";
import { useAsync } from "../lib/use-async";

export function HomePage() {
  const state = useAsync(async () => {
    const [data, series, flow, offices] = await Promise.all([overview(), spendingByYear(), sankeyGraph(), awardingOffices()]);
    return { data, series, flow, offices };
  }, []);
  if (state.loading) return <Loading />;
  if (state.error || !state.data) return <Failure message={state.error ?? "The overview could not be loaded."} />;
  const { data, series, flow, offices } = state.data;
  const obligations = asNumber(data.totals.obligations);
  const overTime = asNumber(data.timeTotals.spending_over_time);
  const differ = obligations !== null && overTime !== null && Math.abs(obligations - overTime) > 0.5;
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">Public records</p>
        <h1 className="max-w-3xl font-heading text-4xl leading-tight">Follow cited USAID obligations next to the files that name the recipient.</h1>
        <p className="max-w-3xl text-sm leading-6">
          The November 24, 2026 USAID Files release is a set of memos, emails, briefings, spreadsheets, and videos. Obligation and outlay totals on this page are sums of USAspending fields for recipients matched to a name in those files. A file mentioning a recipient is not a statement that the award funded the activity in the file.
        </p>
        <details className="max-w-3xl rounded-lg border border-border bg-card px-3 py-2 text-sm">
          <summary className="cursor-pointer">How these totals are built</summary>
          <p className="mt-2 text-muted-foreground">
            Award Amount is the field returned by USAspending spending_by_award. On the {formatNumber(data.checks.checked)} largest awards in this database, it matched award-detail total_obligation {formatNumber(data.checks.amount_matches)} times. Total Outlays matched total_outlay {formatNumber(data.checks.outlay_matches)} times. spending_over_time is a different API aggregate. Dollars printed inside a file are listed on the document and are not added here.
          </p>
        </details>
      </section>
      <section className="grid gap-3 md:grid-cols-3">
        <article className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <h2 className="text-sm font-medium">Award Amount</h2>
          <p className="font-heading text-3xl">{formatUsd(obligations)}</p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            Sum of Award Amount on {formatNumber(data.totals.award_count)} prime awards to {formatNumber(data.totals.recipient_count)} matched recipients. Each award is counted once.
          </p>
        </article>
        <article className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <h2 className="text-sm font-medium">Total Outlays</h2>
          <p className="font-heading text-3xl">{formatUsd(data.totals.outlays)}</p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">Sum of the USAspending Total Outlays field on the same awards. Outlays are not obligations.</p>
        </article>
        <article className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <h2 className="text-sm font-medium">spending_over_time</h2>
          <p className="font-heading text-3xl">{formatUsd(overTime)}</p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            Sum of aggregated_amount from USAspending spending_over_time for matched recipients that have a UEI. The search is that UEI, awarding agency USAID, from October 1, 2007 through September 30, 2026. Award Amount is the current lifetime obligation, so the two totals are not the same number.
            {differ ? " This total differs from the Award Amount sum. Both figures are shown as returned." : ""}
          </p>
        </article>
      </section>
      <section className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <h2 className="text-sm font-medium">Subawards, as filed and counted once</h2>
        <p className="mt-2 text-sm leading-6">
          Positive prime-subaward lines sum to {formatUsd(data.subawardTotals.raw_amount)} as filed ({formatNumber(data.subawardTotals.raw_lines)} lines). Counting each subaward once — a later report replaces the total when it restates it, a smaller or negative amount is added, a zero does not erase it, and an exact duplicate is dropped — the total is {formatUsd(data.subawardTotals.deduped_amount)} ({formatNumber(data.subawardTotals.deduped_lines)} lines). The flow diagram uses the counted total. The comparison with USAspending is on the data notes page.
        </p>
      </section>
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-heading text-2xl">Awarding office</h2>
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          {formatNumber(offices.coverage.with_office)} of {formatNumber(offices.coverage.awards)} matched awards have an awarding office from the USAspending award detail. The search result for that field is blank. Filter by office on the awards and recipients pages.
          {offices.rows.length > 15 ? ` The table shows the 15 largest of ${formatNumber(offices.rows.length)} offices.` : ""}
        </p>
        <Table>
          <thead>
            <tr>
              <Th>Office</Th>
              <Th>Award Amount</Th>
              <Th>Awards</Th>
              <Th>Recipients</Th>
            </tr>
          </thead>
          <tbody>
            {offices.rows.slice(0, 15).map((row) => (
              <tr key={row.office}>
                <Td>
                  <Link to={`/awards?office=${encodeURIComponent(row.office)}`} className="underline-offset-4 hover:underline">
                    {row.office}
                  </Link>
                </Td>
                <Td>{formatUsd(row.amount)}</Td>
                <Td>{formatNumber(row.awards)}</Td>
                <Td>{formatNumber(row.recipients)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-heading text-2xl">Matched recipients by Award Amount</h2>
          <CsvButton filename="recipients.csv" rows={data.top} />
        </div>
        <p className="text-xs text-muted-foreground">Included when the match confidence is at least 0.85. The badge is the match method, not a claim about the purpose of the award.</p>
        <ul className="flex flex-col gap-3 md:hidden">
          {data.top.map((row) => {
            const ueiLink = usaspendingRecipient(row.recipient_uei);
            return (
              <li key={String(row.recipient_key)} className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
                <Link to={`/recipients/${encodeURIComponent(String(row.recipient_key))}`} className="font-medium underline-offset-4 hover:underline">
                  {String(row.recipient_name)}
                </Link>
                {ueiLink ? (
                  <a href={ueiLink} className="mt-1 block text-xs text-primary underline-offset-4 hover:underline">
                    USAspending UEI {String(row.recipient_uei)}
                  </a>
                ) : null}
                <p className="mt-2 text-sm">Award Amount {formatUsd(row.obligations)}</p>
                <p className="text-sm">Total Outlays {formatUsd(row.outlays)}</p>
                <p className="text-sm">{formatNumber(row.award_count)} awards</p>
                <div className="mt-2">
                  <MatchBadge confidence={row.confidence} method={row.method} />
                </div>
              </li>
            );
          })}
        </ul>
        <div className="hidden md:block">
          <Table>
            <thead>
              <tr>
                <Th>Recipient</Th>
                <Th>Award Amount</Th>
                <Th>Total Outlays</Th>
                <Th>Awards</Th>
                <Th>Match</Th>
              </tr>
            </thead>
            <tbody>
              {data.top.map((row) => {
                const ueiLink = usaspendingRecipient(row.recipient_uei);
                return (
                  <tr key={String(row.recipient_key)}>
                    <Td>
                      <Link to={`/recipients/${encodeURIComponent(String(row.recipient_key))}`} className="font-medium underline-offset-4 hover:underline">
                        {String(row.recipient_name)}
                      </Link>
                      {ueiLink ? (
                        <a href={ueiLink} className="mt-1 block text-xs text-primary underline-offset-4 hover:underline">
                          USAspending UEI {String(row.recipient_uei)}
                        </a>
                      ) : null}
                    </Td>
                    <Td>{formatUsd(row.obligations)}</Td>
                    <Td>{formatUsd(row.outlays)}</Td>
                    <Td>{formatNumber(row.award_count)}</Td>
                    <Td>
                      <MatchBadge confidence={row.confidence} method={row.method} />
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl">Agency, recipient, subrecipient</h2>
        <p className="text-xs leading-5 text-muted-foreground">
          Links into a recipient are that recipient&apos;s Award Amount. The diagram draws the 12 largest awarding offices among those recipients and groups the rest as Other awarding offices. The table above lists offices for every matched award. Links out to a subrecipient are counted subaward amounts. Dollar labels are drawn on the larger links; smaller links keep the amount on hover so the labels do not stack. Omitted from the counted links: zero or VOID lines ({formatNumber(flow.omittedLines)} lines, {formatUsd(flow.omittedAmount)}). The other-recipients node is the exact sum of Award Amount outside the {formatNumber(flow.topCount)} largest recipients ({formatNumber(flow.otherPrimeCount)} recipients). A remainder is Award Amount minus the counted subaward lines, and only when every subaward page for that recipient finished and no VOID line had a positive amount.
          {flow.incomplete ? ` ${formatNumber(flow.incomplete)} large recipients were not given a remainder because their subaward pull was incomplete.` : ""}
          {flow.unbalanced ? ` ${formatNumber(flow.unbalanced)} recipients had subaward lines totaling more than Award Amount, so no remainder was drawn.` : ""}
        </p>
        <SankeyChart nodes={flow.nodes} links={flow.links} />
      </section>
      <section className="flex flex-col gap-3">
        <div className="flex items-end justify-between gap-2">
          <h2 className="font-heading text-2xl">spending_over_time by fiscal year</h2>
          <CsvButton filename="spending.csv" rows={series} />
        </div>
        <TimeChart rows={series} />
        <Table>
          <thead>
            <tr>
              <Th>Fiscal year</Th>
              <Th>aggregated_amount</Th>
              <Th>Grants</Th>
              <Th>Contracts</Th>
              <Th>IDVs</Th>
              <Th>Other</Th>
            </tr>
          </thead>
          <tbody>
            {series.map((row) => (
              <tr key={String(row.fiscal_year)}>
                <Td>{String(row.fiscal_year)}</Td>
                <Td>{formatUsd(row.aggregated_amount)}</Td>
                <Td>{formatUsd(row.grant_obligations)}</Td>
                <Td>{formatUsd(row.contract_obligations)}</Td>
                <Td>{formatUsd(row.idv_obligations)}</Td>
                <Td>{formatUsd(row.other_obligations)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>
      <section className="grid gap-3 md:grid-cols-4">
        {(
          [
            ["Documents", data.counts.documents],
            ["Extracted entities", data.counts.entities],
            ["Mentions", data.counts.mentions],
            ["Prime awards loaded", data.counts.awards],
          ] as [string, unknown][]
        ).map(([label, value]) => (
          <article key={label} className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
            <h2 className="text-sm">{label}</h2>
            <p className="font-heading text-2xl">{formatNumber(value)}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
