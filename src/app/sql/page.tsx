import type { Metadata } from "next";
import Link from "next/link";
import { Waiting } from "@/components/waiting";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ledgerStatus, query } from "@/lib/db";
import { prepareUserSql } from "@/lib/sql-guard";

export const metadata: Metadata = { title: "SQL" };

const EXAMPLES = [
  {
    label: "Top matched recipients",
    sql: `SELECT recipient_name, recipient_uei, sum(award_amount) AS award_amount, count(*) AS awards
FROM awards
WHERE recipient_key IN (SELECT recipient_key FROM entity_matches WHERE include_in_totals)
GROUP BY 1, 2
ORDER BY award_amount DESC NULLS LAST
LIMIT 10`,
  },
  {
    label: "Files with no parsed dollar amount",
    sql: `SELECT title, filename, source_url
FROM documents d
WHERE media_type = 'pdf'
  AND NOT EXISTS (
    SELECT 1 FROM document_amounts a
    WHERE a.doc_id = d.doc_id AND a.amount_usd IS NOT NULL
  )
ORDER BY release_ordinal`,
  },
  {
    label: "Award IDs printed in a file",
    sql: `SELECT d.title, l.page_number, a.award_id, a.recipient_name, a.award_amount, l.quote, a.source_url
FROM document_award_links l
JOIN documents d ON d.doc_id = l.doc_id
LEFT JOIN awards a ON a.generated_internal_id = l.generated_internal_id
WHERE l.identifier_type = 'award_id'
ORDER BY a.award_amount DESC NULLS LAST`,
  },
  {
    label: "Match methods",
    sql: `SELECT method, include_in_totals, count(*) AS matches, min(confidence) AS min_confidence, max(confidence) AS max_confidence
FROM entity_matches
GROUP BY 1, 2
ORDER BY matches DESC`,
  },
];

export default async function SqlPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const status = await ledgerStatus();
  if (!status.ready) return <Waiting message={status.message} tail={status.tail} />;
  const params = await searchParams;
  const raw = params.q;
  const submitted = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  let rows: Record<string, unknown>[] | null = null;
  let error: string | null = null;
  let truncated = false;
  if (submitted.trim()) {
    try {
      const prepared = prepareUserSql(submitted);
      rows = await query<Record<string, unknown>>(prepared.sql);
      truncated = prepared.wrapped && rows.length === 500;
    } catch (cause) {
      error = cause instanceof Error ? cause.message : String(cause);
    }
  }
  const columns = rows?.[0] ? Object.keys(rows[0]) : [];
  const csvHref = `/api/export?view=sql&q=${encodeURIComponent(submitted)}`;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-heading text-3xl">SQL</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          The console runs against the same DuckDB file as the rest of the app. Tables include documents, pages, entities, mentions,
          document_amounts, awards, subawards, obligations_by_year, entity_matches, and document_award_links.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <aside className="flex flex-col gap-2">
          {EXAMPLES.map((example) => (
            <Link
              key={example.label}
              href={`/sql?q=${encodeURIComponent(example.sql)}`}
              className="rounded-lg border border-border bg-card px-3 py-2 text-left text-sm hover:bg-accent"
            >
              {example.label}
            </Link>
          ))}
        </aside>
        <form method="get" action="/sql" className="flex flex-col gap-3">
          <textarea
            name="q"
            rows={10}
            spellCheck={false}
            defaultValue={submitted || EXAMPLES[0].sql}
            className="w-full rounded-lg border border-input bg-card p-3 font-mono text-xs"
          />
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="rounded-lg bg-primary px-3 py-1.5 text-sm text-primary-foreground">
              Run
            </button>
            {rows?.length ? (
              <a href={csvHref} className="rounded-lg border border-border px-3 py-1.5 text-sm">
                CSV
              </a>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            One read-only statement. SELECT and WITH results stop at 500 rows. The connection cannot write or read files.
          </p>
          {error ? <p className="rounded-md bg-[#f6e6e1] px-3 py-2 text-sm text-[#8d3f2b]">{error}</p> : null}
          {truncated ? <p className="text-xs text-muted-foreground">Showing the first 500 rows.</p> : null}
          {rows && !rows.length ? <p className="text-sm text-muted-foreground">The statement returned no rows.</p> : null}
          {rows && rows.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  {columns.map((column) => (
                    <TableHead key={column}>{column}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, index) => (
                  <TableRow key={index}>
                    {columns.map((column) => (
                      <TableCell key={column} className="max-w-xs align-top">
                        {row[column] === null || row[column] === undefined ? "—" : String(row[column])}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : null}
        </form>
      </div>
    </div>
  );
}
