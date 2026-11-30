const FILE_FUNCTION =
  /\b(read_csv|read_csv_auto|read_parquet|read_json|read_json_auto|read_text|read_blob|parquet_scan|iceberg_scan|delta_scan|glob)\s*\(/i;

export function prepareUserSql(input: string): { sql: string; wrapped: boolean } {
  const raw = input.trim();
  if (!raw) throw new Error("Enter a statement.");
  if (raw.length > 8000) throw new Error("Statements are limited to 8,000 characters.");
  const withoutTrailing = raw.replace(/;+\s*$/, "");
  if (withoutTrailing.includes(";")) throw new Error("Submit one statement.");
  if (/--|\/\*/.test(withoutTrailing)) throw new Error("Remove comments before running a statement.");
  if (FILE_FUNCTION.test(withoutTrailing)) {
    throw new Error("File-reading functions are not available in this console.");
  }
  if (!/^(select|with|explain|describe|show|summarize)\b/i.test(withoutTrailing)) {
    throw new Error("Start with SELECT, WITH, EXPLAIN, DESCRIBE, SHOW, or SUMMARIZE.");
  }
  if (/^(select|with)\b/i.test(withoutTrailing)) {
    return {
      sql: `SELECT * FROM (${withoutTrailing}) AS user_query LIMIT 500`,
      wrapped: true,
    };
  }
  return { sql: withoutTrailing, wrapped: false };
}
