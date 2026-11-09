import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import type { NextRequest } from "next/server";
import { resolveUploadPath } from "@/lib/storage";
import { KEY_PATTERN, MIME_BY_EXT } from "@/lib/uploads";

/** Entrega os arquivos enviados pelo painel (modo local), com suporte a Range para vídeo. */
export async function GET(request: NextRequest, ctx: RouteContext<"/uploads/[...key]">) {
  const key = (await ctx.params).key.join("/");
  if (!KEY_PATTERN.test(key)) return new Response("não encontrado", { status: 404 });

  let file: string;
  let size: number;
  try {
    file = resolveUploadPath(key);
    size = (await stat(file)).size;
  } catch {
    return new Response("não encontrado", { status: 404 });
  }

  const type = MIME_BY_EXT[key.split(".").pop() ?? ""] ?? "application/octet-stream";
  const headers = new Headers({
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    // nomes de arquivo levam timestamp, então nunca mudam de conteúdo
    "Cache-Control": "public, max-age=31536000, immutable",
  });

  const range = request.headers.get("range");
  const match = range && /bytes=(\d*)-(\d*)/.exec(range);
  if (match && (match[1] || match[2])) {
    const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
    const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
    const body = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream;
    return new Response(body, { status: 206, headers });
  }

  headers.set("Content-Length", String(size));
  return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, { headers });
}
