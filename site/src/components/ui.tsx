import type { ReactNode } from "react";
import { toCsv } from "../lib/format";

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-sm">{children}</table>
    </div>
  );
}

export function Th({ children }: { children: ReactNode }) {
  return <th className="h-10 px-2 text-left align-middle font-medium whitespace-nowrap">{children}</th>;
}

export function Td({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`border-b border-border p-2 align-top break-words ${className}`}>{children}</td>;
}

export function MatchBadge({ confidence, method }: { confidence: unknown; method: unknown }) {
  const number = typeof confidence === "number" ? confidence : Number(confidence);
  const score = Number.isFinite(number) ? number.toFixed(2) : "—";
  return (
    <span className="inline-flex h-auto max-w-full flex-wrap gap-1 rounded-md border border-border px-2 py-0.5 text-xs">
      matched <span className="text-muted-foreground">{score}</span>
      <span className="text-muted-foreground">{String(method ?? "")}</span>
    </span>
  );
}

export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function CsvButton({ filename, rows }: { filename: string; rows: Record<string, unknown>[] }) {
  return (
    <button
      type="button"
      className="text-sm text-primary underline-offset-4 hover:underline"
      onClick={() => downloadCsv(filename, rows)}
    >
      CSV
    </button>
  );
}
