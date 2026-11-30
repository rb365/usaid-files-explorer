import { NextResponse } from "next/server";
import { ledgerStatus, query } from "@/lib/db";
import { readFilters } from "@/lib/filters";
import { toCsv } from "@/lib/format";
import { exportView } from "@/lib/queries";
import { prepareUserSql } from "@/lib/sql-guard";

export async function GET(request: Request) {
  const status = await ledgerStatus();
  if (!status.ready) {
    return new NextResponse(status.message, { status: 503 });
  }
  const url = new URL(request.url);
  const view = url.searchParams.get("view") ?? "";
  const filters = readFilters(Object.fromEntries(url.searchParams.entries()));
  try {
    const rows =
      view === "sql"
        ? await query<Record<string, unknown>>(prepareUserSql(url.searchParams.get("q") ?? "").sql)
        : await exportView(view, filters);
    const csv = toCsv(rows);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${view}.csv"`,
      },
    });
  } catch (error) {
    return new NextResponse(error instanceof Error ? error.message : String(error), { status: 400 });
  }
}
