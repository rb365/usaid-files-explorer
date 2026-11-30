import { Link, useSearchParams } from "react-router-dom";
import { FilterBar } from "../components/filters";
import { Failure, Loading } from "../components/shell";
import { CsvButton, MatchBadge, Table, Td, Th } from "../components/ui";
import { filtersToSearch, readFilters } from "../lib/filters";
import { formatUsd, formatWhen, qualityFlagLabels } from "../lib/format";
import { filterOptions, listAwards } from "../lib/queries";
import { useAsync } from "../lib/use-async";

export function AwardsPage() {
  const [params] = useSearchParams();
  const filters = readFilters(Object.fromEntries(params.entries()));
  const state = useAsync(async () => {
    const [rows, options] = await Promise.all([listAwards(filters), filterOptions()]);
    return { rows, options };
  }, [params.toString()]);
  const action = `${import.meta.env.BASE_URL}awards`;
  if (state.loading) return <Loading label="Loading awards…" />;
  if (state.error || !state.data) return <Failure message={state.error ?? "Awards could not be loaded."} />;
  const { rows, options } = state.data;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-heading text-3xl">Prime awards</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            USAID is the awarding agency, the funding agency, or both. Award Amount matches award-detail total_obligation on these rows. Total Outlays is the search field. Awarding office comes from the award detail record, because the search result leaves that field blank. The Notes column flags incomplete pre-2017 outlays, a difference from the obligation, a negative outlay, counted subawards above the prime, and a masked recipient name. The year filter uses the fiscal year of Base Obligation Date.
          </p>
        </div>
        <CsvButton filename="awards.csv" rows={rows} />
      </div>
      <FilterBar action={action} filters={filters} options={options} />
      {filters.note ? (
        <p className="text-sm">
          Showing awards flagged {qualityFlagLabels(filters.note).join("") || filters.note}.{" "}
          <Link className="underline-offset-4 hover:underline" to="/awards">
            Clear the note filter
          </Link>
          {" · "}
          <Link className="underline-offset-4 hover:underline" to="/notes">
            Data notes
          </Link>
        </p>
      ) : null}
      {!rows.length ? <p className="text-sm text-muted-foreground">No awards match these filters.</p> : null}
      <p className="text-xs text-muted-foreground md:hidden">The award table scrolls sideways. Descriptions stay inside their cell.</p>
      <Table>
        <thead>
          <tr>
            <Th>Recipient</Th>
            <Th>Award</Th>
            <Th>Award Amount</Th>
            <Th>Total Outlays</Th>
            <Th>Type</Th>
            <Th>Awarding office</Th>
            <Th>FY</Th>
            <Th>Place</Th>
            <Th>Notes</Th>
            <Th>Match</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={String(row.generated_internal_id)}>
              <Td>
                <Link to={`/recipients/${encodeURIComponent(String(row.recipient_key))}`} className="underline-offset-4 hover:underline">
                  {String(row.recipient_name)}
                </Link>
              </Td>
              <Td>
                <a href={String(row.source_url)} className="underline-offset-4 hover:underline">
                  {String(row.award_id)}
                </a>
                <span className="mt-1 line-clamp-4 block max-w-sm text-xs leading-5 text-muted-foreground">{String(row.description ?? "")}</span>
              </Td>
              <Td>{formatUsd(row.award_amount)}</Td>
              <Td>{formatUsd(row.total_outlays)}</Td>
              <Td>
                {String(row.award_type ?? "")}
                <span className="block text-xs text-muted-foreground">{String(row.usaid_role)} USAID</span>
              </Td>
              <Td>{String(row.awarding_office ?? "—")}</Td>
              <Td>
                {row.fiscal_year ? String(row.fiscal_year) : "—"}
                <span className="block text-xs text-muted-foreground">{formatWhen(row.base_obligation_date)}</span>
              </Td>
              <Td>{String(row.place_country_name ?? row.place_country_code ?? "—")}</Td>
              <Td>
                {qualityFlagLabels(row.quality_flags).length
                  ? qualityFlagLabels(row.quality_flags).join("; ")
                  : "—"}
              </Td>
              <Td>
                <MatchBadge confidence={row.confidence} method={row.method} />
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      {rows.length === 500 ? (
        <p className="text-xs text-muted-foreground">
          Showing the first 500 awards. CSV on this page contains these rows. A wider extract is available from the SQL console.
          {filtersToSearch(filters) ? "" : ""}
        </p>
      ) : null}
    </div>
  );
}
