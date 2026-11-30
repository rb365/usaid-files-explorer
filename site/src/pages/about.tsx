import { Failure, Loading } from "../components/shell";
import { Table, Td, Th } from "../components/ui";
import { dbStatus } from "../lib/db";
import { formatNumber, formatUsd, formatWhen } from "../lib/format";
import { aboutBundle, overview } from "../lib/queries";
import { useAsync } from "../lib/use-async";

export function AboutPage() {
  const state = useAsync(async () => {
    const [about, data] = await Promise.all([aboutBundle(), overview()]);
    return { about, data };
  }, []);
  if (state.loading) return <Loading />;
  if (state.error || !state.data) return <Failure message={state.error ?? "The notes could not be loaded."} />;
  const { about, data } = state.data;
  const run = about.run;
  const status = dbStatus();
  return (
    <div className="flex max-w-5xl flex-col gap-8 text-sm leading-6">
      <section>
        <h1 className="font-heading text-4xl">About this ledger</h1>
        <p className="mt-3">
          This is a reading aid for the USAID Files release and the USAspending records of organizations named in it. It does not score programs, infer intent, or fill in redacted text. This public copy queries Parquet tables in the browser. It does not host the source PDFs.
        </p>
        <p className="mt-2 text-muted-foreground">
          Browser engine {status.wasm}. Tables were written by {status.builtWith}. Published data size {formatNumber(status.bytes)} bytes.
        </p>
      </section>
      <section>
        <h2 className="font-heading text-2xl">Sources</h2>
        <ul className="mt-2 list-disc pl-5">
          <li>
            File index and files:{" "}
            <a className="text-primary underline-offset-4 hover:underline" href="https://www.usaid.gov/">
              usaid.gov
            </a>
            , fetched {run ? formatWhen(run.index_fetched_at) : "—"}. The index listed {run ? String(run.record_count) : "—"} files. Each document page on this site links to the original file URL.
          </li>
          <li>
            Prime awards, outlays, fiscal-year aggregates, and subawards: the USAspending API, agency name “Agency for International Development”, search window 2007-10-01 through 2026-09-30.
          </li>
          <li>ForeignAssistance.gov did not return a recipient-level extract. Recipient totals are not taken from that site.</li>
        </ul>
        {run?.publisher_notice ? (
          <blockquote className="mt-4 border-l-2 border-border pl-4 text-muted-foreground">
            <p className="text-xs uppercase tracking-[0.12em]">Publisher notice, stored as published</p>
            <p className="mt-2">{String(run.publisher_notice)}</p>
          </blockquote>
        ) : null}
      </section>
      <section>
        <h2 className="font-heading text-2xl">What a match means</h2>
        <p className="mt-2">
          A recipient is included in money totals only when a name in the files matches a USAspending recipient at confidence 0.85 or higher. Exact normalized legal-name equality is 0.95. A curated alias is 0.85. A legal-suffix pattern is included at 0.90 only when the normalized names are equal. Award ids and UEIs copied from a page are stored at 1.00. A leading “The”, an ampersand, and punctuation are folded before that comparison. Family Health International (FHI), UEI HHNXTKC5P8N9, is included with FHI 360 because that legal name is an alternate name on UEI VRAASTY11EA3; the two UEIs are still listed separately. Fuzzy matches are not loaded.
        </p>
      </section>
      <section>
        <h2 className="font-heading text-2xl">Known gaps</h2>
        <ul className="mt-2 list-disc pl-5">
          <li>{String(data.filesWithoutAmounts.documents)} text-bearing PDFs contain no dollar amount the parser accepted.</li>
          <li>A file that names a recipient is not evidence that an award funded the activity in the file.</li>
          <li>Awarding Office on the award search is blank. The office stored here is the award-detail bureau or mission, and it can be filtered on the award and recipient pages.</li>
          <li>A subaward total uses the cumulative-or-incremental rule on the data notes page. The filed sum and the counted sum are both shown. Pre-2017 awards with no outlay, negative outlays, subawards above the prime, and masked recipient names are flagged on the award table.</li>
          <li>Videos are catalogued and not transcribed. Redaction boxes that are only images were not turned into names.</li>
          <li>Award Amount and spending_over_time are different USAspending aggregates. Both are shown.</li>
        </ul>
      </section>
      <section>
        <h2 className="font-heading text-2xl">Ingest notes</h2>
        <ul className="mt-2 flex flex-col gap-3">
          {about.notes.map((note) => (
            <li key={String(note.topic)}>
              <p className="font-medium">{String(note.topic)}</p>
              <p className="text-muted-foreground">{String(note.note)}</p>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="font-heading text-2xl">Award Amount spot check</h2>
        <p className="mt-2 text-muted-foreground">
          For the largest awards, Award Amount was compared with award-detail total_obligation, and Total Outlays with total_outlay.
        </p>
        <Table>
          <thead>
            <tr>
              <Th>Award</Th>
              <Th>Award Amount</Th>
              <Th>total_obligation</Th>
              <Th>Amounts equal</Th>
              <Th>Total Outlays</Th>
              <Th>total_outlay</Th>
              <Th>Outlays equal</Th>
            </tr>
          </thead>
          <tbody>
            {about.checks.map((check) => (
              <tr key={String(check.generated_internal_id)}>
                <Td className="max-w-[12rem]">{String(check.generated_internal_id)}</Td>
                <Td>{formatUsd(check.award_amount)}</Td>
                <Td>{formatUsd(check.detail_total_obligation)}</Td>
                <Td>{check.amounts_equal ? "yes" : "no"}</Td>
                <Td>{formatUsd(check.search_outlays)}</Td>
                <Td>{check.detail_total_outlay === null || check.detail_total_outlay === undefined ? "—" : formatUsd(check.detail_total_outlay)}</Td>
                <Td>{check.outlays_equal ? "yes" : "no"}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>
    </div>
  );
}
