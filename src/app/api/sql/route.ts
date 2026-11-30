import { NextResponse } from "next/server";
import { ledgerStatus, query } from "@/lib/db";
import { prepareUserSql } from "@/lib/sql-guard";

export async function POST(request: Request) {
  const status = await ledgerStatus();
  if (!status.ready) {
    return NextResponse.json({ error: status.message }, { status: 503 });
  }
  const body = await request.json().catch(() => null);
  const sql = body && typeof body.sql === "string" ? body.sql : "";
  try {
    const prepared = prepareUserSql(sql);
    const rows = await query<Record<string, unknown>>(prepared.sql);
    return NextResponse.json({
      rows,
      truncated: prepared.wrapped && rows.length === 500,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 400 },
    );
  }
}
