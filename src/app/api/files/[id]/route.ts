import { createHash } from "crypto";
import { createReadStream } from "fs";
import path from "path";
import { Readable } from "stream";
import { NextResponse } from "next/server";
import { ledgerStatus, query } from "@/lib/db";

const hashes = new Map<string, string>();

async function sha256(filePath: string): Promise<string> {
  const cached = hashes.get(filePath);
  if (cached) return cached;
  const digest = createHash("sha256");
  await new Promise<void>((resolve, reject) => {
    const stream = createReadStream(filePath);
    stream.on("data", (chunk) => digest.update(chunk));
    stream.on("end", () => resolve());
    stream.on("error", reject);
  });
  const value = digest.digest("hex");
  hashes.set(filePath, value);
  return value;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[a-f0-9]{64}$/.test(id)) return new NextResponse("Not found", { status: 404 });
  const status = await ledgerStatus();
  if (!status.ready) return new NextResponse(status.message, { status: 503 });
  const rows = await query<{
    local_path: string | null;
    media_type: string;
    sha256: string | null;
    filename: string;
    prefix_ok: boolean | null;
  }>(`SELECT local_path, media_type, sha256, filename, prefix_ok FROM documents WHERE doc_id = $id`, { id });
  const row = rows[0];
  if (!row?.local_path || row.prefix_ok === false || row.sha256 !== id) {
    return new NextResponse("Not found", { status: 404 });
  }
  const root = path.resolve(process.cwd(), "data", "files");
  const resolved = path.resolve(row.local_path);
  if (!resolved.startsWith(root + path.sep)) return new NextResponse("Not found", { status: 404 });
  const digest = await sha256(resolved);
  if (digest !== row.sha256) return new NextResponse("Stored hash does not match the file.", { status: 409 });
  const types: Record<string, string> = {
    pdf: "application/pdf",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    mp4: "video/mp4",
  };
  const filename = row.filename.replace(/[^\w.\-]+/g, "_");
  const stream = Readable.toWeb(createReadStream(resolved)) as ReadableStream;
  return new NextResponse(stream, {
    headers: {
      "Content-Type": types[row.media_type] ?? "application/octet-stream",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
