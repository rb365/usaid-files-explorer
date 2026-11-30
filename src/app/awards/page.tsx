import type { Metadata } from "next";
import Link from "next/link";
import { FilterBar } from "@/components/filter-bar";
import { MatchBadge } from "@/components/match-badge";
import { Waiting } from "@/components/waiting";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ledgerStatus } from "@/lib/db";
import { filtersToSearch, readFilters } from "@/lib/filters";
import { formatUsd, formatWhen, recipientHref } from "@/lib/format";
import { filterOptions, listAwards } from "@/lib/queries";

export const metadata: Metadata = { title: "Awards" };

export default async function AwardsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const status = await ledgerStatus();
  if (!status.ready) return <Waiting message={status.message} tail={status.tail} />;
  const filters = readFilters(await searchParams);
  const [rows, options] = await Promise.all([listAwards(filters), filterOptions()]);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-heading text-3xl">Prime awards</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            USAID is the awarding agency, the funding agency, or both. Award Amount and Total Outlays are the search-result fields.
            The year filter uses the fiscal year of Base Obligation Date.
          </p>
        </div>
        <a className="text-sm text-primary underline-offset-4 hover:underline" href={`/api/export${filtersToSearch(filters, { view: "awards" })}`}>
          CSV
        </a>
      </div>
      <FilterBar action="/awards" clearHref="/awards" filters={filters} options={options} />
      {!rows.length ? <p className="text-sm text-muted-foreground">No awards match these filters.</p> : null}
      <p className="text-xs text-muted-foreground md:hidden">The award table scrolls sideways. Descriptions stay inside their cell.</p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Recipient</TableHead>
            <TableHead>Award</TableHead>
            <TableHead>Award Amount</TableHead>
            <TableHead>Total Outlays</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>FY</TableHead>
            <TableHead>Place</TableHead>
            <TableHead>Match</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={String(row.generated_internal_id)}>
              <TableCell>
                <Link href={recipientHref(String(row.recipient_key))} className="underline-offset-4 hover:underline">
                  {String(row.recipient_name)}
                </Link>
              </TableCell>
              <TableCell>
                <a href={String(row.source_url)} className="underline-offset-4 hover:underline">
                  {String(row.award_id)}
                </a>
                <span title={String(row.description ?? "")} className="mt-1 line-clamp-4 block max-w-sm text-xs leading-5 break-words whitespace-normal text-muted-foreground">{String(row.description ?? "")}</span>
              </TableCell>
              <TableCell>{formatUsd(row.award_amount)}</TableCell>
              <TableCell>{formatUsd(row.total_outlays)}</TableCell>
              <TableCell>
                {String(row.award_type ?? "")}
                <span className="block text-xs text-muted-foreground">{String(row.usaid_role)} USAID</span>
              </TableCell>
              <TableCell>
                {row.fiscal_year ? String(row.fiscal_year) : "—"}
                <span className="block text-xs text-muted-foreground">{formatWhen(row.base_obligation_date)}</span>
              </TableCell>
              <TableCell>{String(row.place_country_name ?? row.place_country_code ?? "—")}</TableCell>
              <TableCell>
                <MatchBadge confidence={row.confidence} method={row.method} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {rows.length === 500 ? <p className="text-xs text-muted-foreground">Showing the first 500 awards. The CSV contains up to 5,000.</p> : null}
    </div>
  );
}
