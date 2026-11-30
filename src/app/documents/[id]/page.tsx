import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Waiting } from "@/components/waiting";
import { Badge } from "@/components/ui/badge";
import { ledgerStatus } from "@/lib/db";
import { documentHref, formatNumber, formatUsd } from "@/lib/format";
import { documentDetail } from "@/lib/queries";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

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

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const status = await ledgerStatus();
  if (!status.ready) return { title: "Document" };
  const detail = await documentDetail(decodeURIComponent((await params).id));
  return { title: detail ? String(detail.document.title) : "Document" };
}

export default async function DocumentPage({ params, searchParams }: Props) {
  const status = await ledgerStatus();
  if (!status.ready) return <Waiting message={status.message} tail={status.tail} />;
  const id = decodeURIComponent((await params).id);
  const query = await searchParams;
  const term = (Array.isArray(query.q) ? query.q[0] : query.q ?? "").trim();
  const detail = await documentDetail(id);
  if (!detail) notFound();
  const document = detail.document;
  const local = document.prefix_ok !== false && typeof document.sha256 === "string" && document.sha256 === document.doc_id;
  return (
    <div className="flex flex-col gap-6">
      <section>
        <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">{String(document.publisher_category ?? document.media_type)}</p>
        <h1 className="font-heading text-3xl leading-tight">{String(document.title)}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{String(document.publisher_detail ?? document.filename)}</p>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <a href={String(document.source_url)} className="text-primary underline-offset-4 hover:underline">
            Official file
          </a>
          {local ? (
            <a href={`/api/files/${document.doc_id}`} className="text-primary underline-offset-4 hover:underline">
              Local copy
            </a>
          ) : (
            <span className="text-muted-foreground">Local copy not available ({String(document.download_status)})</span>
          )}
          <Link href={`/awards?document=${encodeURIComponent(String(document.doc_id))}`} className="text-primary underline-offset-4 hover:underline">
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
          <p className="text-xs text-muted-foreground">Parsed only when the text states a number. Approximate wording is left unparsed. These figures are not obligations.</p>
          <ul className="flex flex-col gap-2 text-sm">
            {detail.amounts.map((amount, index) => (
              <li key={index}>
                <a href={documentHref(id, amount.page_number as number | null)} className="underline-offset-4 hover:underline">
                  {amount.page_number ? `Page ${amount.page_number}` : String(amount.sheet_name ?? "Cell")}
                  {amount.row_number ? ` row ${amount.row_number}` : ""}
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
            <Badge key={index} variant="outline">
              {String(mention.name)}
              {mention.ambiguous ? " · ambiguous" : ""}
            </Badge>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-heading text-2xl">Text</h2>
        {!detail.pages.length ? (
          <p className="text-sm text-muted-foreground">
            {document.media_type === "mp4"
              ? "This webinar video is in the release. It was not transcribed."
              : "No text was extracted."}
          </p>
        ) : null}
        {detail.pages.map((page) => {
          const pageNumber = page.page_number as number | null;
          const anchor = pageNumber ? `p-${pageNumber}` : `sheet-${String(page.sheet_name)}`;
          const text = String(page.text ?? "");
          return (
            <article key={anchor} id={anchor} className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
              <header className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-xs text-muted-foreground">
                <h3 className="font-heading text-base text-foreground">
                  {pageNumber ? `Page ${pageNumber}` : String(page.sheet_name)}
                </h3>
                <span>
                  {String(page.extract_method)} · {formatNumber(page.char_count)} characters
                  {page.extract_error ? ` · ${String(page.extract_error)}` : ""}
                </span>
              </header>
              {page.extract_method === "ocr" ? (
                <p className="mb-2 text-xs text-muted-foreground">
                  OCR was used because the text layer was nearly empty. Black-box redactions were not reconstructed.
                </p>
              ) : null}
              <pre className="max-h-96 overflow-auto whitespace-pre-wrap font-sans text-sm leading-6">
                <Highlight text={text} term={term} />
              </pre>
            </article>
          );
        })}
      </section>
    </div>
  );
}
