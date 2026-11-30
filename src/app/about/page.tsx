import type { Metadata } from "next";
import { Waiting } from "@/components/waiting";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ledgerStatus } from "@/lib/db";
import { formatUsd, formatWhen } from "@/lib/format";
import { aboutBundle, overview } from "@/lib/queries";

export const metadata: Metadata = { title: "About" };

export default async function AboutPage() {
  const status = await ledgerStatus();
  if (!status.ready) return <Waiting message={status.message} tail={status.tail} />;
  const [about, data] = await Promise.all([aboutBundle(), overview()]);
  const run = about.run;
  return (
    <div className="flex max-w-5xl flex-col gap-8 text-sm leading-6">
      <section>
        <h1 className="font-heading text-4xl">About this ledger</h1>
        <p className="mt-3">
          This is a reading aid for the USAID Files release and the USAspending records of organizations named in it.
          It does not score programs, infer intent, or fill in redacted text.
        </p>
      </section>
      <section>
        <h2 className="font-heading text-2xl">Sources</h2>
        <ul className="mt-2 list-disc pl-5">
          <li>
            File index and files: <a className="text-primary underline-offset-4 hover:underline" href="https://www.usaid.gov/">usaid.gov</a>,
            fetched {run ? formatWhen(run.index_fetched_at) : "—"}. The index listed {run ? String(run.record_count) : "—"} files.
            The publisher also links a ZIP of the full set{run?.zip_url ? `: ${String(run.zip_url)}` : ""}. This pipeline downloads each linked file and checks the SHA-256 prefix embedded in the filename.
          </li>
          <li>
            Prime awards, outlays, fiscal-year aggregates, and subawards: the USAspending API, agency name “Agency for International Development”,
            search window 2007-10-01 through 2026-09-30. USAspending documents that date as the start of its award search.
          </li>
          <li>
            ForeignAssistance.gov did not return a recipient-level extract during this run. Its result is in the notes below. Recipient totals are not taken from that site.
          </li>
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
          A recipient is included in money totals only when a name in the files matches a USAspending recipient under an explicit rule, at confidence 0.85 or higher.
          Exact normalized legal-name equality is 0.95. A curated alias, such as an acronym or “Facebook” beside “Meta Platforms”, is 0.85.
          An organization found only by a legal-name pattern is included at 0.90 only when the normalized names are equal.
          Award IDs and UEIs copied from a page are stored at confidence 1.00 and do not by themselves add a new recipient to the totals.
          Names that only fuzzy-match are not loaded into the award tables.
        </p>
        <p className="mt-2">
          Separate UEIs stay separate. Google and YouTube are not collapsed, and a Google pattern does not absorb “Google Ireland”.
        </p>
      </section>
      <section>
        <h2 className="font-heading text-2xl">Known gaps</h2>
        <ul className="mt-2 list-disc pl-5">
          <li>{String(data.filesWithoutAmounts.documents)} text-bearing PDFs contain no dollar amount the parser accepted. Many of the files are correspondence.</li>
          <li>Approximate phrases such as “about $5 million” are stored as text and are not given a number. “Up to” and “more than” keep the stated number and a qualifier, and are not added to any total.</li>
          <li>Videos are downloaded when the pipeline is run without the skip flag, and they are not transcribed.</li>
          <li>USAID award rows usually leave Awarding Sub Agency equal to the agency and Awarding Office empty. The flow diagram does not invent a bureau.</li>
          <li>CFDA 98.001 is USAID’s generic foreign-assistance code. Program filters use co-mentions in the files, and the label says so.</li>
          <li>Subaward lines were not requested for every prime award of very large recipients. The flow diagram says when a remainder was withheld for that reason.</li>
          <li>Award Amount and spending_over_time answer different questions. The overview prints both when they differ.</li>
          <li>Redaction markers are kept as written. The pipeline does not try to recover covered names, including from OCR of black boxes.</li>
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
          For the largest awards, the pipeline compared Award Amount with the award-detail field total_obligation, and Total Outlays with total_outlay.
          DuckDB {status.version}.
        </p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Award</TableHead>
              <TableHead>Award Amount</TableHead>
              <TableHead>total_obligation</TableHead>
              <TableHead>Amounts equal</TableHead>
              <TableHead>Total Outlays</TableHead>
              <TableHead>total_outlay</TableHead>
              <TableHead>Outlays equal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {about.checks.map((check) => (
              <TableRow key={String(check.generated_internal_id)}>
                <TableCell className="max-w-[12rem] truncate">{String(check.generated_internal_id)}</TableCell>
                <TableCell>{formatUsd(check.award_amount)}</TableCell>
                <TableCell>{formatUsd(check.detail_total_obligation)}</TableCell>
                <TableCell>{check.amounts_equal ? "yes" : "no"}</TableCell>
                <TableCell>{formatUsd(check.search_outlays)}</TableCell>
                <TableCell>{check.detail_total_outlay === null || check.detail_total_outlay === undefined ? "—" : formatUsd(check.detail_total_outlay)}</TableCell>
                <TableCell>{check.outlays_equal ? "yes" : "no"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>
      <section>
        <h2 className="font-heading text-2xl">Refresh</h2>
        <p className="mt-2">
          From the project directory, run <code className="rounded bg-secondary px-1">npm run ingest</code>. The command re-downloads the index, reuses files whose hash prefix still matches, rebuilds the database, and writes Parquet files under data/parquet. A later batch can be picked up by running it again after the publisher updates the index.
        </p>
      </section>
    </div>
  );
}
