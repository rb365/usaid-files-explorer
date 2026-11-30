"use client";

import { asNumber, formatUsd } from "@/lib/format";

export function TimeChart({ rows }: { rows: Record<string, unknown>[] }) {
  const points = rows
    .map((row) => ({ year: Number(row.fiscal_year), amount: asNumber(row.aggregated_amount) ?? 0 }))
    .filter((row) => Number.isFinite(row.year));
  if (!points.length) {
    return <p className="text-sm text-muted-foreground">USAspending returned no spending_over_time rows for this selection.</p>;
  }
  const max = Math.max(...points.map((point) => point.amount), 1);
  const width = 880;
  const height = 240;
  const bar = width / points.length;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="Obligations by fiscal year">
      {points.map((point, index) => {
        const h = (point.amount / max) * (height - 36);
        const x = index * bar;
        return (
          <g key={point.year}>
            <rect x={x + 4} y={height - 24 - h} width={Math.max(bar - 8, 2)} height={h} fill="#0e5f58">
              <title>{`FY${point.year}: ${formatUsd(point.amount)}`}</title>
            </rect>
            {points.length <= 24 ? (
              <text x={x + bar / 2} y={height - 8} textAnchor="middle" className="fill-[#5c564e] text-[10px]">
                {point.year}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
