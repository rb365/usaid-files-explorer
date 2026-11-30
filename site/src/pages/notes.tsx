import { Link } from "react-router-dom";
import { Failure, Loading } from "../components/shell";
import { Table, Td, Th } from "../components/ui";
import { asNumber, formatNumber, formatUsd } from "../lib/format";
import { dataNotes } from "../lib/queries";
import { useAsync } from "../lib/use-async";

const METRIC_LABELS: Record<string, string> = {
  award_amount: "Award Amount",
  outlays: "Outlays",
  subawards_filed: "Subawards, every line",
  subawards_counted: "Subawards, counted once",
  spending_over_time: "spending_over_time",
};

function metricLabel(metric: unknown): string {
  return METRIC_LABELS[String(metric)] ?? String(metric);
}

export function NotesPage() {
  const state = useAsync(() => dataNotes(), []);
  if (state.loading) return <Loading label="Loading the reconciliation…" />;
  if (state.error || !state.data) return <Failure message={state.error ?? "The data notes could not be loaded."} />;
  const { flags, reconciliation, maskedSubs } = state.data;
  const overview = reconciliation.filter((row) => row.scope === "overview");
  const recipients = reconciliation.filter((row) => row.scope === "recipient" && row.metric === "award_amount");
  const matched = recipients.filter((row) => row.within_tolerance === true || row.within_tolerance === 1);
  const gaps = reconciliation.filter(
    (row) => row.scope === "recipient" && row.within_tolerance !== true && row.within_tolerance !== 1,
  );
  return (
    <div className="flex max-w-5xl flex-col gap-8 text-sm leading-6">
      <section>
        <h1 className="font-heading text-4xl">Data notes</h1>
        <p className="mt-3">
          Three different dollar figures show up on an award, and they are not three ways of saying the same thing. This page says what each one is, which source field it came from, and where this ledger still differs from USAspending.
        </p>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl">Award Amount, outlays, and subawards</h2>
        <p>
          <strong>Award Amount</strong> is the obligation: the dollars USAspending says have been put on the award. On the award detail record that number is <code>total_obligation</code>. This ledger stores the search field called Award Amount. For the awards checked here, that field and <code>total_obligation</code> are the same number.
        </p>
        <p>
          <strong>Outlays</strong> are dollars paid out, not dollars promised. The search field is Total Outlays and the detail field is <code>total_outlay</code>. Where the detail record has an outlay, the two match. A lot of older awards have no outlay at all. A blank or zero outlay on an award that started before 2017 is the usual state of the file, not a second obligation.
        </p>
        <p>
          <strong>Subawards</strong> are what the prime reported giving to someone else under the FFATA rule. That rule says each report states the total amount of the subaward, not a separate slice. A later report often restates that total. USAspending’s <code>total_subaward_amount</code> adds every stored report, so the same subaward can be counted many times. This ledger keeps one total: a later positive amount replaces the running total when it is at least 80 percent of it, a smaller positive amount is added, a negative amount is added as a reduction, and a zero does not wipe the subaward out. Exact repeat reports are kept once.
        </p>
        <p>
          <strong>spending_over_time</strong> is a different USAspending total. It adds transactions whose action date falls between October 1, 2007 and September 30, 2026. Award Amount is the lifetime obligation, including transactions from before that window on awards the search still returns. The fiscal-year figure is limited to the recipient’s UEI when the award has one, so a short name does not pull in a different legal entity.
        </p>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl">Flags on the award table</h2>
        <p>An award can carry more than one of these. The awards page can be opened on a single flag.</p>
        <ul className="list-disc pl-5">
          <li>
            <Link className="underline-offset-4 hover:underline" to="/awards?note=pre2017_outlay">
              Pre-2017 outlays incomplete
            </Link>
            : {formatNumber(flags.pre2017_outlay)} awards, Award Amount {formatUsd(flags.pre2017_amount)}. The award started before January 1, 2017, the obligation is positive, and Total Outlays is blank or zero.
          </li>
          <li>
            <Link className="underline-offset-4 hover:underline" to="/awards?note=obligation_gap">
              Award Amount differs from the obligation
            </Link>
            : {formatNumber(flags.obligation_gap)} awards. Award Amount and <code>total_obligation</code> differ by more than one dollar.
          </li>
          <li>
            <Link className="underline-offset-4 hover:underline" to="/awards?note=negative_outlay">
              Negative outlays
            </Link>
            : {formatNumber(flags.negative_outlay)} awards, summing to {formatUsd(flags.negative_outlay_amount)}. A negative outlay is a net of a refund, a recovered advance, or a correcting entry.
          </li>
          <li>
            <Link className="underline-offset-4 hover:underline" to="/awards?note=subaward_exceeds">
              Subawards exceed the prime
            </Link>
            : {formatNumber(flags.subaward_exceeds)} awards. The counted subaward total is above both the obligation and, when the detail has one, the all-options ceiling. Counted subawards on those awards sum to {formatUsd(flags.exceeds_subawards)} against obligations of {formatUsd(flags.exceeds_primes)}.
          </li>
          <li>
            <Link className="underline-offset-4 hover:underline" to="/awards?note=masked">
              Masked recipients
            </Link>
            : {formatNumber(flags.masked)} prime awards whose recipient is Miscellaneous Foreign Awardees, a Domestic or Foreign Awardees (Undisclosed) placeholder, or Multiple Recipients. Among subaward lines, masked subrecipient names account for {formatNumber(maskedSubs.counted_lines)} counted lines and {formatUsd(maskedSubs.counted_amount)}.
          </li>
        </ul>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl">Overview reconciliation</h2>
        <p>
          The explorer figure is what this site adds up. The USAspending figure is the award-detail field, or <code>spending_over_time</code> for that row. A row is inside the check when the difference is at most $1 million and at most 1 percent.
        </p>
        <Table>
          <thead>
            <tr>
              <Th>Comparison</Th>
              <Th>Explorer</Th>
              <Th>USAspending</Th>
              <Th>Difference</Th>
            </tr>
          </thead>
          <tbody>
            {overview.map((row) => (
              <tr key={String(row.metric)}>
                <Td>
                  {metricLabel(row.metric)}
                  <span className="mt-1 block text-xs text-muted-foreground">{String(row.reason)}</span>
                </Td>
                <Td>{formatUsd(row.explorer_amount)}</Td>
                <Td>{formatUsd(row.usaspending_amount)}</Td>
                <Td>
                  {formatUsd(row.difference)}
                  {asNumber(row.difference_pct) !== null ? ` (${asNumber(row.difference_pct)?.toFixed(2)}%)` : ""}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl">Recipients</h2>
        <p>
          {formatNumber(matched.length)} of {formatNumber(recipients.length)} matched recipients have an Award Amount within $1 million and within 1 percent of the sum of <code>total_obligation</code>. The rows below are every recipient comparison outside that band. Award Amount rows that match are omitted here; the full table is in the published reconciliation file.
        </p>
        {!gaps.length ? <p className="text-muted-foreground">No recipient comparison is outside the band.</p> : null}
        <Table>
          <thead>
            <tr>
              <Th>Recipient</Th>
              <Th>Comparison</Th>
              <Th>Explorer</Th>
              <Th>USAspending</Th>
              <Th>Difference</Th>
            </tr>
          </thead>
          <tbody>
            {gaps.map((row) => (
              <tr key={`${row.recipient_key}-${row.metric}`}>
                <Td>
                  {row.recipient_key ? (
                    <Link to={`/recipients/${encodeURIComponent(String(row.recipient_key))}`} className="underline-offset-4 hover:underline">
                      {String(row.recipient_name)}
                    </Link>
                  ) : (
                    String(row.recipient_name)
                  )}
                </Td>
                <Td>
                  {metricLabel(row.metric)}
                  <span className="mt-1 block max-w-sm text-xs text-muted-foreground">{String(row.reason)}</span>
                </Td>
                <Td>{formatUsd(row.explorer_amount)}</Td>
                <Td>{formatUsd(row.usaspending_amount)}</Td>
                <Td>
                  {formatUsd(row.difference)}
                  {asNumber(row.difference_pct) !== null ? ` (${asNumber(row.difference_pct)?.toFixed(2)}%)` : ""}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>
    </div>
  );
}
