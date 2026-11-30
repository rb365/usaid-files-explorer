import { Link, useParams, useSearchParams } from "react-router-dom";
import { Failure, Loading } from "../components/shell";
import { Table, Td, Th } from "../components/ui";
import { formatNumber, formatUsd } from "../lib/format";
import { documentDetail, listDocuments } from "../lib/queries";
import { useAsync } from "../lib/use-async";

export function DocumentsPage() {
  const [params] = useSearchParams();
  const term = (params.get("q") ?? "").trim();
  const state = useAsync(() => listDocuments(term), [term]);
  const action = `${import.meta.env.BASE_URL}documents`;
  if (state.loading) return <Loading label="Searching documents…" />;
  if (state.error || !state.data) return <Failure message={state.error ?? "Documents could not be loaded."} />;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-heading text-3xl">Documents</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          Full-text search is over the extracted page text. The original file stays on usaid.gov. This site does not host the PDFs.
        </p>
      </div>
      <form method="get" action={action} className="flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={term}
          placeholder="Search titles and page text"
          className="h-9 min-w-64 flex-1 rounded-lg border border-input bg-card px-3 text-sm"
        />
        <button type="submit" className="h-9 rounded-lg bg-primary px-3 text-sm text-primary-foreground">
          Search
        </button>
      </form>
      <p className="text-xs text-muted-foreground">{state.data.length} files</p>
      <Table>
        <thead>
          <tr>
            <Th>Title</Th>
            <Th>Type</Th>
            <Th>Pages</Th>
            <Th>Mentions</Th>
          </tr>
        </thead>
        <tbody>
          {state.data.map((row) => (
            <tr key={String(row.doc_id)}>
              <Td>
                <Link to={`/documents/${row.doc_id}${term ? `?q=${encodeURIComponent(term)}` : ""}`} className="underline-offset-4 hover:underline">
                  {String(row.title)}
                </Link>
                <span className="mt-1 block text-xs text-muted-foreground">{String(row.filename)}</span>
              </Td>
              <Td>{String(row.media_type)}</Td>
              <Td>{formatNumber(row.page_count)}</Td>
              <Td>{formatNumber(row.mentions)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function Highlight({ text, term }: { text: string; term: string }) {
  if (!term) return <>{text}</>;
  const parts = text.split(new RegExp(`(${escapeRegExp(term)})`, "ig"));
  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === term.toLowerCase() ? (
          <mark key={index} className="bg-[#efe0c0]">
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

export function DocumentPage() {
  const params = useParams();
  const [search] = useSearchParams();
  const id = decodeURIComponent(params.id ?? "");
  const term = (search.get("q") ?? "").trim();
  const state = useAsync(() => documentDetail(id), [id]);
  if (state.loading) return <Loading label="Loading this document…" />;
  if (state.error) return <Failure message={state.error} />;
  const detail = state.data;
  if (!detail) return <Failure message="That document is not in the release index stored here." />;
  const document = detail.document;
  return (
    <div className="flex flex-col gap-6">
      <section>
        <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">{String(document.publisher_category ?? document.media_type)}</p>
        <h1 className="font-heading text-3xl leading-tight">{String(document.title)}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{String(document.publisher_detail ?? document.filename)}</p>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <a href={String(document.source_url)} className="text-primary underline-offset-4 hover:underline">
            Official file on usaid.gov
          </a>
          <Link to={`/awards?document=${encodeURIComponent(String(document.doc_id))}`} className="text-primary underline-offset-4 hover:underline">
            Awards to recipients named here
          </Link>
        </div>
      </section>
      {detail.links.length ? (
        <section className="flex flex-col gap-2">
          <h2 className="font-heading text-2xl">Award identifiers found in the text</h2>
          <ul className="flex flex-col gap-2 text-sm">
            {detail.links.map((link, index) => (
              <li key={index}>
                <a href={String(link.source_url ?? "#")} className="underline-offset-4 hover:underline">
                  {String(link.award_id ?? link.recipient_uei ?? link.generated_internal_id)}
                </a>
                <span className="text-muted-foreground">
                  {" "}
                  · {String(link.identifier_type)} · confidence {formatNumber(link.confidence)} · {String(link.method)}
                </span>
                <p className="text-[#8d3f2b]">“{String(link.quote ?? "")}”</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {detail.amounts.length ? (
        <section className="flex flex-col gap-2">
          <h2 className="font-heading text-2xl">Dollar figures printed in this file</h2>
          <p className="text-xs text-muted-foreground">Parsed only when the text states a number. These figures are not obligations.</p>
          <ul className="flex flex-col gap-2 text-sm">
            {detail.amounts.map((amount, index) => (
              <li key={index}>
                <a href={amount.page_number ? `#p-${amount.page_number}` : undefined} className="underline-offset-4 hover:underline">
                  {amount.page_number ? `Page ${amount.page_number}` : String(amount.sheet_name ?? "Cell")}
                </a>
                <span className="text-[#8d3f2b]">
                  {" "}
                  {String(amount.raw_text)}
                  {amount.qualifier ? ` (${amount.qualifier})` : ""}
                  {amount.amount_usd !== null ? ` · ${formatUsd(amount.amount_usd)}` : " · not parsed"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">No dollar amount was parsed from this file.</p>
      )}
      <section className="flex flex-col gap-2">
        <h2 className="font-heading text-2xl">Names extracted from this file</h2>
        <div className="flex flex-wrap gap-2">
          {detail.mentions.slice(0, 80).map((mention, index) => (
            <span key={index} className="rounded-md border border-border px-2 py-0.5 text-xs">
              {String(mention.name)}
              {mention.ambiguous ? " · ambiguous" : ""}
            </span>
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="font-heading text-2xl">Text</h2>
        {!detail.pages.length ? (
          <p className="text-sm text-muted-foreground">
            {document.media_type === "mp4" ? "This webinar video is in the release. It was not transcribed." : "No text was extracted."}
          </p>
        ) : null}
        {detail.pages.map((page) => {
          const pageNumber = page.page_number as number | null;
          const anchor = pageNumber ? `p-${pageNumber}` : `sheet-${String(page.sheet_name)}`;
          return (
            <article key={anchor} id={anchor} className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
              <header className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-xs text-muted-foreground">
                <h3 className="font-heading text-base text-foreground">{pageNumber ? `Page ${pageNumber}` : String(page.sheet_name)}</h3>
                <span>
                  {String(page.extract_method)} · {formatNumber(page.char_count)} characters
                </span>
              </header>
              {page.extract_method === "ocr" ? (
                <p className="mb-2 text-xs text-muted-foreground">OCR was used because the text layer was nearly empty. Black-box redactions were not reconstructed.</p>
              ) : null}
              <pre className="max-h-96 overflow-auto whitespace-pre-wrap font-sans text-sm leading-6">
                <Highlight text={String(page.text ?? "")} term={term} />
              </pre>
            </article>
          );
        })}
      </section>
    </div>
  );
}
