import type { Metadata } from "next";
import Link from "next/link";
import { Waiting } from "@/components/waiting";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ledgerStatus } from "@/lib/db";
import { documentHref, formatNumber } from "@/lib/format";
import { listDocuments } from "@/lib/queries";

export const metadata: Metadata = { title: "Documents" };

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const status = await ledgerStatus();
  if (!status.ready) return <Waiting message={status.message} tail={status.tail} />;
  const params = await searchParams;
  const q = (Array.isArray(params.q) ? params.q[0] : params.q ?? "").trim();
  const rows = await listDocuments(q);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-heading text-3xl">Documents</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            The index is the file list published at usaid.gov. Search looks at the title, filename, and extracted page text. Videos are listed and not transcribed.
          </p>
        </div>
        <a className="text-sm text-primary underline-offset-4 hover:underline" href={`/api/export?view=documents${q ? `&q=${encodeURIComponent(q)}` : ""}`}>
          CSV
        </a>
      </div>
      <form action="/documents" className="flex flex-wrap gap-2">
        <Input name="q" defaultValue={q} placeholder="Search the files" className="max-w-md" />
        <Button type="submit">Search</Button>
      </form>
      {!rows.length ? <p className="text-sm text-muted-foreground">No documents matched.</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Pages with text</TableHead>
            <TableHead>Mentions</TableHead>
            <TableHead>Parsed amounts</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={String(row.doc_id)}>
              <TableCell>
                <Link href={documentHref(String(row.doc_id))} className="underline-offset-4 hover:underline">
                  {String(row.title)}
                </Link>
                <span className="mt-1 block text-xs text-muted-foreground">{String(row.publisher_category ?? row.filename)}</span>
              </TableCell>
              <TableCell>{String(row.media_type)}</TableCell>
              <TableCell>
                {formatNumber(row.text_page_count)}
                <span className="block text-xs text-muted-foreground">{row.page_count ? `of ${formatNumber(row.page_count)}` : String(row.download_status)}</span>
              </TableCell>
              <TableCell>{formatNumber(row.mentions)}</TableCell>
              <TableCell>{formatNumber(row.parsed_amounts)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
