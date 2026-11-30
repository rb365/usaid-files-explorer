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

function trimFixed(text: string): string {
  return text.replace(/\.0$/, "");
}

export function formatUsdShort(value: unknown): string {
  const number = asNumber(value);
  if (number === null) return "—";
  const sign = number < 0 ? "-" : "";
  const abs = Math.abs(number);
  const tiers: { unit: number; suffix: string; digits: (scaled: number) => number }[] = [
    { unit: 1e12, suffix: "T", digits: () => 1 },
    { unit: 1e9, suffix: "B", digits: () => 1 },
    { unit: 1e6, suffix: "M", digits: (scaled) => (scaled >= 100 ? 0 : 1) },
    { unit: 1e3, suffix: "K", digits: (scaled) => (scaled >= 100 ? 0 : 1) },
  ];
  for (let index = 0; index < tiers.length; index += 1) {
    const tier = tiers[index];
    if (abs < tier.unit) continue;
    const scaled = abs / tier.unit;
    const digits = tier.digits(scaled);
    if (Number(scaled.toFixed(digits)) >= 1000 && index > 0) {
      const larger = tiers[index - 1];
      const promoted = abs / larger.unit;
      return `${sign}$${trimFixed(promoted.toFixed(larger.digits(promoted)))}${larger.suffix}`;
    }
    return `${sign}$${trimFixed(scaled.toFixed(digits))}${tier.suffix}`;
  }
  return formatUsd(number);
}

export function formatShare(part: unknown, total: unknown): string | null {
  const numerator = asNumber(part);
  const denominator = asNumber(total);
  if (numerator === null || denominator === null || denominator === 0) return null;
  const pct = (numerator / denominator) * 100;
  if (!Number.isFinite(pct)) return null;
  const abs = Math.abs(pct);
  const digits = abs >= 10 ? 0 : abs >= 1 ? 1 : 2;
  return `${pct.toFixed(digits)}%`;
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

const FLAG_LABELS: Record<string, string> = {
  pre2017_outlay: "Pre-2017 outlays incomplete",
  obligation_gap: "Award Amount differs from obligation",
  negative_outlay: "Negative outlay",
  subaward_exceeds: "Subawards exceed the prime",
  masked: "Masked recipient",
};

export function qualityFlagLabels(flags: unknown): string[] {
  if (!flags || typeof flags !== "string") return [];
  return flags
    .split(",")
    .map((flag) => FLAG_LABELS[flag] ?? flag)
    .filter(Boolean);
}

export function maskedRecipient(name: unknown): boolean {
  const text = String(name ?? "").toUpperCase();
  return (
    text.includes("MISCELLANEOUS FOREIGN AWARDEE") ||
    text.includes("DOMESTIC AWARDEE") ||
    text.includes("FOREIGN AWARDEES (UNDISCLOSED)") ||
    text.includes("MULTIPLE RECIPIENTS")
  );
}
