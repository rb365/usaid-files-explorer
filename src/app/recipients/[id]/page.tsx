import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MatchBadge } from "@/components/match-badge";
import { TimeChart } from "@/components/time-chart";
import { Waiting } from "@/components/waiting";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ledgerStatus } from "@/lib/db";
import { asNumber, documentHref, formatUsd, formatWhen, usaspendingRecipient } from "@/lib/format";
import { recipientProfile } from "@/lib/queries";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const status = await ledgerStatus();
  if (!status.ready) return { title: "Recipient" };
  const profile = await recipientProfile(decodeURIComponent((await params).id));
  const name = profile?.awards[0]?.recipient_name ?? profile?.matches[0]?.recipient_name;
  return { title: name ? String(name) : "Recipient" };
}

export default async function RecipientPage({ params }: Props) {
  const status = await ledgerStatus();
  if (!status.ready) return <Waiting message={status.message} tail={status.tail} />;
  const key = decodeURIComponent((await params).id);
  const profile = await recipientProfile(key);
  if (!profile) notFound();
  const included = profile.matches.some((match) => match.include_in_totals);
  const name = String(profile.awards[0]?.recipient_name ?? profile.matches[0]?.recipient_name ?? key);
  const uei = profile.awards.find((award) => award.recipient_uei)?.recipient_uei ?? profile.matches[0]?.recipient_uei;
  const ueiLink = usaspendingRecipient(uei);
  const obligations = profile.awards.reduce((sum, award) => sum + (asNumber(award.award_amount) ?? 0), 0);
  const outlays = profile.awards.reduce((sum, award) => sum + (asNumber(award.total_outlays) ?? 0), 0);
  const overTime = profile.yearly.reduce((sum, row) => sum + (asNumber(row.aggregated_amount) ?? 0), 0);

  return (
    <div className="flex flex-col gap-8">
      <section>
        <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">Recipient</p>
        <h1 className="font-heading text-4xl">{name}</h1>
        <div className="mt-3 flex flex-wrap gap-2">
          {profile.matches.map((match) => (
            <MatchBadge key={String(match.match_id)} confidence={match.confidence} method={match.method} />
          ))}
        </div>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
          {String(profile.matches[0]?.evidence ?? "")} Files that mention the matched name are listed below. Those mentions do not itemize these obligations.
        </p>
        {ueiLink ? (
          <a href={ueiLink} className="mt-2 inline-block text-sm text-primary underline-offset-4 hover:underline">
            USAspending recipient {String(uei)}
          </a>
        ) : null}
        {!included ? (
          <p className="mt-3 rounded-md bg-[#f6e6e1] px-3 py-2 text-sm text-[#8d3f2b]">
            This match is stored as a candidate and is excluded from overview totals.
          </p>
        ) : null}
      </section>

      <section className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-xs text-muted-foreground">Sum of Award Amount</p>
          <p className="font-heading text-3xl">{formatUsd(obligations)}</p>
          <p className="mt-1 text-xs text-muted-foreground">{profile.awards.length} prime awards in this database</p>
        </div>
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-xs text-muted-foreground">Sum of Total Outlays</p>
          <p className="font-heading text-3xl">{formatUsd(outlays)}</p>
        </div>
        <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-xs text-muted-foreground">Sum of spending_over_time</p>
          <p className="font-heading text-3xl">{formatUsd(overTime)}</p>
          <p className="mt-1 text-xs text-muted-foreground">Awarding-agency USAID aggregate. Not reconciled to Award Amount.</p>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl">Spending by fiscal year</h2>
        <TimeChart rows={profile.yearly} />
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-end justify-between">
          <h2 className="font-heading text-2xl">Prime awards</h2>
          <a className="text-sm text-primary underline-offset-4 hover:underline" href={`/api/export?view=awards&recipient=${encodeURIComponent(key)}`}>
            CSV
          </a>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Award</TableHead>
              <TableHead>Award Amount</TableHead>
              <TableHead>Total Outlays</TableHead>
              <TableHead>Base obligation</TableHead>
              <TableHead>Place</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {profile.awards.map((award) => (
              <TableRow key={String(award.generated_internal_id)}>
                <TableCell>
                  <a href={String(award.source_url)} className="underline-offset-4 hover:underline">
                    {String(award.award_id)}
                  </a>
                  <span className="mt-1 block max-w-md text-xs text-muted-foreground">{String(award.description ?? "")}</span>
                </TableCell>
                <TableCell>{formatUsd(award.award_amount)}</TableCell>
                <TableCell>{formatUsd(award.total_outlays)}</TableCell>
                <TableCell>
                  {formatWhen(award.base_obligation_date)}
                  <span className="block text-xs text-muted-foreground">{award.fiscal_year ? `FY ${award.fiscal_year}` : ""}</span>
                </TableCell>
                <TableCell>{String(award.place_country_name ?? award.place_country_code ?? "—")}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl">Subawards under these prime awards</h2>
        <p className="text-xs text-muted-foreground">Lines from the USAspending subaward endpoint. VOID ids and zero amounts are kept in the table.</p>
        {!profile.outgoing.length ? <p className="text-sm text-muted-foreground">No subaward lines were stored for these prime awards.</p> : null}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Subrecipient</TableHead>
              <TableHead>Subaward</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Action date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {profile.outgoing.map((row) => (
              <TableRow key={String(row.subaward_key)}>
                <TableCell>{String(row.subrecipient_name ?? "—")}</TableCell>
                <TableCell>
                  <a href={String(row.source_url)} className="underline-offset-4 hover:underline">
                    {String(row.subaward_id ?? "—")}
                  </a>
                  <span className="block text-xs text-muted-foreground">{String(row.description ?? "")}</span>
                </TableCell>
                <TableCell>{formatUsd(row.amount)}</TableCell>
                <TableCell>{formatWhen(row.action_date)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl">Awards where this name is the sub-awardee</h2>
        <p className="text-xs text-muted-foreground">
          Returned by a subaward search filtered to USAID as the awarding agency. The prime recipient may not be named in the files.
        </p>
        {!profile.incoming.length ? <p className="text-sm text-muted-foreground">No incoming subawards were returned for this name.</p> : null}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Prime recipient</TableHead>
              <TableHead>Prime award</TableHead>
              <TableHead>Subaward amount</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {profile.incoming.map((row) => (
              <TableRow key={String(row.subaward_key)}>
                <TableCell>{String(row.prime_recipient_name ?? "—")}</TableCell>
                <TableCell>
                  {row.source_url ? (
                    <a href={String(row.source_url)} className="underline-offset-4 hover:underline">
                      {String(row.prime_award_id ?? "—")}
                    </a>
                  ) : (
                    String(row.prime_award_id ?? "—")
                  )}
                </TableCell>
                <TableCell>{formatUsd(row.amount)}</TableCell>
                <TableCell>{formatWhen(row.action_date)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl">Files that name this recipient</h2>
        {!profile.mentions.length ? <p className="text-sm text-muted-foreground">No extracted mention was stored for the matched entity.</p> : null}
        <ul className="flex flex-col gap-3">
          {profile.mentions.map((mention, index) => (
            <li key={index} className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
              <Link href={documentHref(String(mention.doc_id), mention.page_number as number | null)} className="text-sm font-medium underline-offset-4 hover:underline">
                {String(mention.title)}
                {mention.page_number ? `, page ${mention.page_number}` : ""}
                {mention.sheet_name ? `, ${mention.sheet_name}` : ""}
                {mention.row_number ? `, row ${mention.row_number}` : ""}
              </Link>
              <p className="mt-2 text-sm leading-6 text-[#8d3f2b]">“{String(mention.quote)}”</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Extractor {String(mention.extractor)} · entity {String(mention.entity_name)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-2xl">Dollar figures on the same page</h2>
        <p className="text-xs leading-5 text-muted-foreground">
          These amounts were parsed from a page or cell that also contains the matched name. They are document statements. They are not added to Award Amount, and the page does not necessarily attribute the figure to this recipient.
        </p>
        {!profile.amounts.length ? <p className="text-sm text-muted-foreground">No parsed dollar amount shares a page with these mentions.</p> : null}
        <ul className="flex flex-col gap-3">
          {profile.amounts.map((amount, index) => (
            <li key={index} className="text-sm">
              <Link href={documentHref(String(amount.doc_id), amount.page_number as number | null)} className="underline-offset-4 hover:underline">
                {String(amount.title)}
              </Link>
              <span className="ml-2 text-[#8d3f2b]">
                {String(amount.raw_text)}
                {amount.qualifier ? ` (${String(amount.qualifier)})` : ""}
                {amount.amount_usd !== null ? ` · parsed ${formatUsd(amount.amount_usd)}` : " · not parsed"}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
