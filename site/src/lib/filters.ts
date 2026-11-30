export type Filters = {
  year: string;
  country: string;
  docCountry: string;
  recipient: string;
  program: string;
  awardType: string;
  document: string;
  office: string;
  q: string;
  note: string;
};

const NOTES = new Set(["pre2017_outlay", "obligation_gap", "negative_outlay", "subaward_exceeds", "masked"]);

type SearchParams = Record<string, string | string[] | undefined>;

function one(params: SearchParams, key: string): string {
  const value = params[key];
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? "").trim();
}

export function readFilters(params: SearchParams): Filters {
  return {
    year: /^\d{4}$/.test(one(params, "year")) ? one(params, "year") : "",
    country: one(params, "country").slice(0, 8),
    docCountry: one(params, "docCountry").slice(0, 120),
    recipient: one(params, "recipient").slice(0, 160),
    program: one(params, "program").slice(0, 160),
    awardType: one(params, "awardType").slice(0, 80),
    document: one(params, "document").slice(0, 80),
    office: one(params, "office").slice(0, 180),
    q: one(params, "q").slice(0, 200),
    note: NOTES.has(one(params, "note")) ? one(params, "note") : "",
  };
}

export function filtersToSearch(filters: Filters, extra?: Record<string, string>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  for (const [key, value] of Object.entries(extra ?? {})) {
    if (value) params.set(key, value);
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

export type FilterOption = { value: string; label: string };
