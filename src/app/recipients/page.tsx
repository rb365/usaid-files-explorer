import type { Metadata } from "next";
import Link from "next/link";
import { FilterBar } from "@/components/filter-bar";
import { MatchBadge } from "@/components/match-badge";
import { Waiting } from "@/components/waiting";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ledgerStatus } from "@/lib/db";
import { filtersToSearch, readFilters } from "@/lib/filters";
import { formatNumber, formatUsd, recipientHref, usaspendingRecipient } from "@/lib/format";
import { filterOptions, listRecipients } from "@/lib/queries";

export const metadata: Metadata = { title: "Recipients" };

export default async function RecipientsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const status = await ledgerStatus();
  if (!status.ready) return <Waiting message={status.message} tail={status.tail} />;
  const filters = readFilters(await searchParams);
  const [rows, options] = await Promise.all([listRecipients(filters), filterOptions()]);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-heading text-3xl">Recipients</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Grouped by recipient key. A UEI keeps separate legal names apart. Obligations are the sum of Award Amount for awards that pass the filters.
          </p>
        </div>
        <a className="text-sm text-primary underline-offset-4 hover:underline" href={`/api/export${filtersToSearch(filters, { view: "recipients" })}`}>
          CSV
        </a>
      </div>
      <FilterBar action="/recipients" clearHref="/recipients" filters={filters} options={options} />
      {!rows.length ? <p className="text-sm text-muted-foreground">No recipients match these filters.</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Recipient</TableHead>
            <TableHead>Award Amount</TableHead>
            <TableHead>Total Outlays</TableHead>
            <TableHead>Awards</TableHead>
            <TableHead>Files</TableHead>
            <TableHead>Match</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const ueiLink = usaspendingRecipient(row.recipient_uei);
            return (
              <TableRow key={String(row.recipient_key)}>
                <TableCell>
                  <Link href={recipientHref(String(row.recipient_key))} className="underline-offset-4 hover:underline">
                    {String(row.recipient_name)}
                  </Link>
                  {ueiLink ? (
                    <a href={ueiLink} className="mt-1 block text-xs text-primary underline-offset-4 hover:underline">
                      {String(row.recipient_uei)}
                    </a>
                  ) : null}
                </TableCell>
                <TableCell>{formatUsd(row.obligations)}</TableCell>
                <TableCell>{formatUsd(row.outlays)}</TableCell>
                <TableCell>{formatNumber(row.award_count)}</TableCell>
                <TableCell>{formatNumber(row.documents)}</TableCell>
                <TableCell>
                  <MatchBadge confidence={row.confidence} method={row.method} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
