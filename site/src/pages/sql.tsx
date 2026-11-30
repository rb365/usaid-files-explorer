import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Failure } from "../components/shell";
import { CsvButton, Table, Td, Th } from "../components/ui";
import { query } from "../lib/db";
import { prepareUserSql } from "../lib/sql-guard";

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

export function SqlPage() {
  const [params, setParams] = useSearchParams();
  const initial = params.get("q") ?? EXAMPLES[0].sql;
  const [sql, setSql] = useState(initial);
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [truncated, setTruncated] = useState(false);

  async function run(text: string) {
    setPending(true);
    setError(null);
    setParams({ q: text }, { replace: true });
    try {
      const prepared = prepareUserSql(text);
      const result = await query<Record<string, unknown>>(prepared.sql);
      setRows(result);
      setTruncated(prepared.wrapped && result.length === 500);
    } catch (cause) {
      setRows(null);
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setPending(false);
    }
  }

  const columns = rows?.[0] ? Object.keys(rows[0]) : [];
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-heading text-3xl">SQL</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          One read-only statement against the same tables as the rest of the site: documents, pages, entities, mentions, document_amounts, awards, subawards, obligations_by_year, entity_matches, and document_award_links. The browser database cannot read files other than these tables.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <aside className="flex flex-col gap-2">
          {EXAMPLES.map((example) => (
            <button
              key={example.label}
              type="button"
              className="rounded-lg border border-border bg-card px-3 py-2 text-left text-sm hover:bg-accent"
              onClick={() => {
                setSql(example.sql);
                void run(example.sql);
              }}
            >
              {example.label}
            </button>
          ))}
        </aside>
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void run(sql);
          }}
        >
          <textarea
            value={sql}
            onChange={(event) => setSql(event.target.value)}
            rows={10}
            spellCheck={false}
            className="w-full rounded-lg border border-input bg-card p-3 font-mono text-xs"
          />
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="rounded-lg bg-primary px-3 py-1.5 text-sm text-primary-foreground" disabled={pending}>
              {pending ? "Running" : "Run"}
            </button>
            {rows?.length ? <CsvButton filename="sql.csv" rows={rows} /> : null}
          </div>
          <p className="text-xs text-muted-foreground">SELECT and WITH results stop at 500 rows. Comments and file-reading functions are refused.</p>
          {error ? <Failure message={error} /> : null}
          {truncated ? <p className="text-xs text-muted-foreground">Showing the first 500 rows.</p> : null}
          {rows && !rows.length ? <p className="text-sm text-muted-foreground">The statement returned no rows.</p> : null}
          {rows && rows.length ? (
            <Table>
              <thead>
                <tr>
                  {columns.map((column) => (
                    <Th key={column}>{column}</Th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={index}>
                    {columns.map((column) => (
                      <Td key={column} className="max-w-xs">
                        {row[column] === null || row[column] === undefined ? "—" : String(row[column])}
                      </Td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : null}
        </form>
      </div>
    </div>
  );
}
