import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { FilterOption, Filters } from "@/lib/filters";

function SelectField({
  label,
  name,
  value,
  options,
  hint,
}: {
  label: string;
  name: string;
  value: string;
  options: FilterOption[];
  hint?: string;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-muted-foreground">
      <span>{label}</span>
      <select
        name={name}
        defaultValue={value}
        className="h-8 rounded-lg border border-input bg-card px-2 text-sm text-foreground"
      >
        <option value="">Any</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint ? <span className="leading-4">{hint}</span> : null}
    </label>
  );
}

export function FilterBar({
  action,
  filters,
  options,
  clearHref,
}: {
  action: string;
  filters: Filters;
  options: Awaited<ReturnType<typeof import("@/lib/queries").filterOptions>>;
  clearHref: string;
}) {
  return (
    <form action={action} className="grid gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10 md:grid-cols-2 xl:grid-cols-4">
      <SelectField
        label="Fiscal year of base obligation date"
        name="year"
        value={filters.year}
        options={options.years}
        hint="Not the fiscal year used by spending_over_time."
      />
      <SelectField
        label="Place of performance"
        name="country"
        value={filters.country}
        options={options.countries}
        hint="Official country code on the award."
      />
      <SelectField
        label="Country named in a file"
        name="docCountry"
        value={filters.docCountry}
        options={options.docCountries}
        hint="Co-mention with the recipient. Not the place of performance."
      />
      <SelectField label="Recipient" name="recipient" value={filters.recipient} options={options.recipients} />
      <SelectField
        label="Program named in a file"
        name="program"
        value={filters.program}
        options={options.programs}
        hint="Co-mention with the recipient. Not a CFDA or program code."
      />
      <SelectField label="Award type group" name="awardType" value={filters.awardType} options={options.awardTypes} />
      <SelectField
        label="File that names the recipient"
        name="document"
        value={filters.document}
        options={options.documents}
      />
      <label className="flex flex-col gap-1 text-xs text-muted-foreground">
        <span>Award ID, recipient, or description</span>
        <Input name="q" defaultValue={filters.q} placeholder="Search award records" />
      </label>
      <div className="flex items-end gap-2">
        <Button type="submit">Apply</Button>
        <a href={clearHref} className="inline-flex h-8 items-center rounded-lg border border-border px-2.5 text-sm">
          Clear
        </a>
      </div>
    </form>
  );
}
