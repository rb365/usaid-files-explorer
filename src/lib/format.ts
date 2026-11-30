export function asNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

export function formatUsd(value: unknown): string {
  const number = asNumber(value);
  if (number === null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(number);
}

export function formatNumber(value: unknown): string {
  const number = asNumber(value);
  if (number === null) return "—";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(number);
}

export function formatConfidence(value: unknown): string {
  const number = asNumber(value);
  if (number === null) return "—";
  return number.toFixed(2);
}

export function formatWhen(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  return String(value).slice(0, 10);
}

export function recipientHref(recipientKey: string): string {
  return `/recipients/${encodeURIComponent(recipientKey)}`;
}

export function documentHref(docId: string, page?: number | null): string {
  const base = `/documents/${encodeURIComponent(docId)}`;
  return page ? `${base}#p-${page}` : base;
}

export function usaspendingRecipient(uei: unknown): string | null {
  if (!uei || typeof uei !== "string") return null;
  return `https://www.usaspending.gov/recipient/uei/${encodeURIComponent(uei)}/latest`;
}

export function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map((header) => csvEscape(row[header])).join(","));
  }
  return lines.join("\n");
}

export function likePattern(term: string): string {
  const escaped = term.replace(/[!%_]/g, (character) => `!${character}`);
  return `%${escaped}%`;
}
