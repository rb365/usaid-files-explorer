import * as duckdb from "@duckdb/duckdb-wasm";
import ehWorker from "@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url";
import mvpWorker from "@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url";
import ehWasm from "@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url";
import mvpWasm from "@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url";

export const WASM_VERSION = "1.33.1-dev57.0";

type SqlValue = string | number | boolean | null;

type ArrowRow = { toJSON?: () => Record<string, unknown> };
type ArrowTable = { toArray: () => ArrowRow[] };

type Manifest = {
  built_with_duckdb: string;
  bytes: number;
  files: { name: string; file: string; rows: number; bytes: number }[];
};

export type DbStatus = { wasm: string; builtWith: string; bytes: number };

const bundles: duckdb.DuckDBBundles = {
  mvp: { mainModule: mvpWasm, mainWorker: mvpWorker },
  eh: { mainModule: ehWasm, mainWorker: ehWorker },
};

let opening: Promise<duckdb.AsyncDuckDBConnection> | null = null;
let status: DbStatus = { wasm: "", builtWith: "", bytes: 0 };

export function dbStatus(): DbStatus {
  return status;
}

function dataUrl(file: string): string {
  const base = import.meta.env.BASE_URL;
  return `${base}data/${file}`;
}

function literal(value: SqlValue): string {
  if (value === null) return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return `'${value.replaceAll("'", "''")}'`;
}

function bind(sql: string, params: Record<string, SqlValue>): string {
  return sql.replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (match, name: string) => {
    if (!Object.prototype.hasOwnProperty.call(params, name)) return match;
    return literal(params[name]);
  });
}

function cell(value: unknown): unknown {
  if (typeof value === "bigint") return Number(value);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return value;
}

function rowsOf(table: ArrowTable): Record<string, unknown>[] {
  return table.toArray().map((row) => {
    const json = row.toJSON ? row.toJSON() : {};
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(json)) out[key] = cell(value);
    return out;
  });
}

async function open(): Promise<duckdb.AsyncDuckDBConnection> {
  const bundle = await duckdb.selectBundle(bundles);
  const worker = new Worker(bundle.mainWorker!);
  const db = new duckdb.AsyncDuckDB(new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING), worker);
  await db.instantiate(bundle.mainModule);
  const conn = await db.connect();
  const manifest = (await (await fetch(dataUrl("manifest.json"))).json()) as Manifest;
  for (const file of manifest.files) {
    const response = await fetch(dataUrl(file.file));
    if (!response.ok) throw new Error(`Could not load ${file.file} (${response.status}).`);
    const buffer = new Uint8Array(await response.arrayBuffer());
    await db.registerFileBuffer(file.file, buffer);
    await conn.query(`CREATE TABLE ${file.name} AS SELECT * FROM read_parquet('${file.file}')`);
  }
  const version = await conn.query("SELECT version() AS version");
  status = {
    wasm: String(rowsOf(version)[0]?.version ?? WASM_VERSION),
    builtWith: manifest.built_with_duckdb,
    bytes: manifest.bytes,
  };
  return conn;
}

export function connection(): Promise<duckdb.AsyncDuckDBConnection> {
  opening ??= open();
  return opening;
}

export async function query<T extends Record<string, unknown>>(
  sql: string,
  params?: Record<string, SqlValue>,
): Promise<T[]> {
  const conn = await connection();
  const text = params ? bind(sql, params) : sql;
  const table = await conn.query(text);
  return rowsOf(table) as T[];
}
