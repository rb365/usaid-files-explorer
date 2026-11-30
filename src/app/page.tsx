import Link from "next/link";
import { SankeyChart } from "@/components/sankey-chart";
import { TimeChart } from "@/components/time-chart";
import { Waiting } from "@/components/waiting";
import { MatchBadge } from "@/components/match-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ledgerStatus } from "@/lib/db";
import { asNumber, formatNumber, formatUsd, recipientHref, usaspendingRecipient } from "@/lib/format";
import { overview, sankeyGraph, spendingByYear } from "@/lib/queries";

export default async function HomePage() {
  const status = await ledgerStatus();
  if (!status.ready) return <Waiting message={status.message} tail={status.tail} />;
  const [data, series, flow] = await Promise.all([overview(), spendingByYear(), sankeyGraph()]);
  const obligations = asNumber(data.totals.obligations);
  const overTime = asNumber(data.timeTotals.spending_over_time);
  const differ = obligations !== null && overTime !== null && Math.abs(obligations - overTime) > 0.5;

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">Public records</p>
        <h1 className="max-w-3xl font-heading text-4xl leading-tight">Follow cited USAID obligations next to the files that name the recipient.</h1>
        <p className="max-w-3xl text-sm leading-6">
          The November 24, 2026 USAID Files release is a set of memos, emails, briefings, spreadsheets, and videos.
          Obligation and outlay totals on this page are sums of USAspending fields for recipients matched to a name in those files.
          A file mentioning a recipient is not a statement that the award funded the activity in the file.
        </p>
        <Dialog>
          <DialogTrigger render={<Button variant="outline" size="sm" className="w-fit" />}>How these totals are built</DialogTrigger>
          <DialogContent>
            <DialogTitle>Two official totals, kept separate</DialogTitle>
            <DialogDescription>
              {`Award Amount is the field returned by USAspending spending_by_award. On the ${formatNumber(data.checks.checked)} largest awards in this database, it matched award-detail total_obligation ${formatNumber(data.checks.amount_matches)} times. Total Outlays matched total_outlay ${formatNumber(data.checks.outlay_matches)} times. spending_over_time is a different API aggregate, grouped by the API's fiscal year. The two totals are not forced to agree. Dollars printed inside a PDF are listed on the document and are not added here.`}
            </DialogDescription>
          </DialogContent>
        </Dialog>
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Award Amount</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-3xl">{formatUsd(obligations)}</p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Sum of Award Amount on {formatNumber(data.totals.award_count)} prime awards to {formatNumber(data.totals.recipient_count)} matched recipients.
              Each award is counted once. Field name stored with the row: Award Amount.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Total Outlays</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-3xl">{formatUsd(data.totals.outlays)}</p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">Sum of the USAspending Total Outlays field on the same awards. Outlays are not obligations.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>spending_over_time</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-3xl">{formatUsd(overTime)}</p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Sum of aggregated_amount from USAspending spending_over_time for the same matched recipients, awarding agency USAID.
              {differ ? " This total differs from the Award Amount sum. Both figures are shown as returned." : ""}
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-heading text-2xl">Matched recipients by Award Amount</h2>
          <Link href="/api/export?view=recipients" className="text-sm text-primary underline-offset-4 hover:underline">
            CSV
          </Link>
        </div>
        <p className="text-xs text-muted-foreground">
          Included when the match confidence is at least 0.85. The badge is the match method, not a claim about the purpose of the award.
        </p>
        <ul className="flex flex-col gap-3 md:hidden">
          {data.top.map((row) => {
            const ueiLink = usaspendingRecipient(row.recipient_uei);
            return (
              <li key={String(row.recipient_key)} className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
                <Link href={recipientHref(String(row.recipient_key))} className="font-medium underline-offset-4 hover:underline">
                  {String(row.recipient_name)}
                </Link>
                {ueiLink ? (
                  <a href={ueiLink} className="mt-1 block text-xs text-primary underline-offset-4 hover:underline">
                    USAspending UEI {String(row.recipient_uei)}
                  </a>
                ) : null}
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">Award Amount</dt>
                    <dd>{formatUsd(row.obligations)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Total Outlays</dt>
                    <dd>{formatUsd(row.outlays)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Awards</dt>
                    <dd>{formatNumber(row.award_count)}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-muted-foreground">Match</dt>
                    <dd>
                      <MatchBadge confidence={row.confidence} method={row.method} />
                    </dd>
                  </div>
                </dl>
              </li>
            );
          })}
        </ul>
        <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Recipient</TableHead>
                <TableHead>Award Amount</TableHead>
                <TableHead>Total Outlays</TableHead>
                <TableHead>Awards</TableHead>
                <TableHead>Match</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.top.map((row) => {
                const ueiLink = usaspendingRecipient(row.recipient_uei);
                return (
                  <TableRow key={String(row.recipient_key)}>
                    <TableCell>
                      <Link href={recipientHref(String(row.recipient_key))} className="font-medium underline-offset-4 hover:underline">
                        {String(row.recipient_name)}
                      </Link>
                      {ueiLink ? (
                        <a href={ueiLink} className="mt-1 block text-xs text-primary underline-offset-4 hover:underline">
                          USAspending UEI {String(row.recipient_uei)}
                        </a>
                      ) : null}
                    </TableCell>
                    <TableCell>{formatUsd(row.obligations)}</TableCell>
                    <TableCell>{formatUsd(row.outlays)}</TableCell>
                    <TableCell>{formatNumber(row.award_count)}</TableCell>
                    <TableCell>
                      <MatchBadge confidence={row.confidence} method={row.method} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl">Agency, recipient, subrecipient</h2>
        <p className="text-xs leading-5 text-muted-foreground">
          Links into a recipient are that recipient&apos;s Award Amount. An awarding office is drawn only when USAspending populated Awarding Office.
          Links out to a subrecipient are summed subaward amounts from the subaward endpoint, excluding VOID ids and amounts of zero
          ({formatNumber(flow.omittedLines)} omitted lines, {formatUsd(flow.omittedAmount)}).
          The &quot;Other matched recipients&quot; node is the exact sum of Award Amount outside the {formatNumber(flow.topCount)} largest recipients
          ({formatNumber(flow.otherPrimeCount)} recipients).
          &quot;No positive subaward line&quot; is Award Amount minus summed positive subaward lines, and only for recipients whose subaward pages all finished and whose VOID lines did not carry a positive amount.
          {flow.incomplete ? ` ${formatNumber(flow.incomplete)} large recipients were not given a remainder because their subaward pull was incomplete.` : ""}
          {flow.unbalanced ? ` ${formatNumber(flow.unbalanced)} recipients had subaward lines totaling more than Award Amount, so no remainder was drawn.` : ""}
        </p>
        <SankeyChart nodes={flow.nodes} links={flow.links} />
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-heading text-2xl">spending_over_time by fiscal year</h2>
          <Link href="/api/export?view=spending" className="text-sm text-primary underline-offset-4 hover:underline">
            CSV
          </Link>
        </div>
        <p className="text-xs text-muted-foreground">
          Each bar is the sum of aggregated_amount across matched recipients for that fiscal year. The year is the API&apos;s fiscal year, not the fiscal year of Base Obligation Date.
        </p>
        <TimeChart rows={series} />
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fiscal year</TableHead>
              <TableHead>aggregated_amount</TableHead>
              <TableHead>Grants</TableHead>
              <TableHead>Contracts</TableHead>
              <TableHead>IDVs</TableHead>
              <TableHead>Other</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {series.map((row) => (
              <TableRow key={String(row.fiscal_year)}>
                <TableCell>{String(row.fiscal_year)}</TableCell>
                <TableCell>{formatUsd(row.aggregated_amount)}</TableCell>
                <TableCell>{formatUsd(row.grant_obligations)}</TableCell>
                <TableCell>{formatUsd(row.contract_obligations)}</TableCell>
                <TableCell>{formatUsd(row.idv_obligations)}</TableCell>
                <TableCell>{formatUsd(row.other_obligations)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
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
          <Card key={label} size="sm">
            <CardHeader>
              <CardTitle>{label}</CardTitle>
            </CardHeader>
            <CardContent className="font-heading text-2xl">{formatNumber(value)}</CardContent>
          </Card>
        ))}
      </section>
      <p className="text-xs leading-5 text-muted-foreground">
        {formatNumber(data.filesWithoutAmounts.documents)} PDF files with extracted text contain no dollar amount this pipeline could parse.
        OCR was used on {formatNumber(data.counts.ocr_pages)} pages. Videos are catalogued and not transcribed.
        Award-detail spot check: Award Amount matched total_obligation on {formatNumber(data.checks.amount_matches)} of {formatNumber(data.checks.checked)} awards,
        and Total Outlays matched total_outlay on {formatNumber(data.checks.outlay_matches)} of those awards.
      </p>
    </div>
  );
}
