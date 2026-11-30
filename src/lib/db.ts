import fs from "fs";
import path from "path";
import { DuckDBConnection, DuckDBInstance } from "@duckdb/node-api";

type SqlValue = string | number | boolean | null;

const dbPath = path.join(process.cwd(), "data", "ledger.duckdb");
const summaryPath = path.join(process.cwd(), "data", "summary.json");

type Cache = { mtimeMs: number; connection: DuckDBConnection };

const globalStore = globalThis as unknown as { __ledgerDb?: Cache };

export type LedgerStatus =
  | { ready: true; version: string }
  | { ready: false; message: string; tail: string | null };

export function ingestTail(): string | null {
  const logPath = path.join(process.cwd(), "data", "ingest.log");
  if (!fs.existsSync(logPath)) return null;
  const lines = fs.readFileSync(logPath, "utf8").trim().split("\n");
  return lines.slice(-4).join("\n");
}

async function connection(): Promise<DuckDBConnection> {
  const mtimeMs = fs.statSync(dbPath).mtimeMs;
  if (globalStore.__ledgerDb && globalStore.__ledgerDb.mtimeMs === mtimeMs) {
    return globalStore.__ledgerDb.connection;
  }
  if (globalStore.__ledgerDb) {
    try {
      globalStore.__ledgerDb.connection.disconnectSync();
    } catch {
      /* The previous connection was already closed. */
    }
  }
  const instance = await DuckDBInstance.create(dbPath, {
    access_mode: "READ_ONLY",
    enable_external_access: "false",
  });
  const opened = await instance.connect();
  globalStore.__ledgerDb = { mtimeMs, connection: opened };
  return opened;
}

export async function query<T extends Record<string, unknown>>(
  sql: string,
  params?: Record<string, SqlValue>,
): Promise<T[]> {
  const conn = await connection();
  const reader = await conn.runAndReadAll(sql, params);
  return reader.getRowObjectsJson() as T[];
}

export async function ledgerStatus(): Promise<LedgerStatus> {
  if (!fs.existsSync(summaryPath) || !fs.existsSync(dbPath)) {
    const running = fs.existsSync(path.join(process.cwd(), "data", "ingest.log"));
    return {
      ready: false,
      message: running
        ? "The ingest pipeline is still running. Figures appear after the database is closed and data/summary.json is written."
        : "The ledger database is not built yet. From the project root, run npm run ingest.",
      tail: ingestTail(),
    };
  }
  try {
    const rows = await query<{ version: string }>("SELECT version() AS version");
    return { ready: true, version: String(rows[0]?.version ?? "unknown") };
  } catch (error) {
    return {
      ready: false,
      message: error instanceof Error ? error.message : String(error),
      tail: ingestTail(),
    };
  }
}
