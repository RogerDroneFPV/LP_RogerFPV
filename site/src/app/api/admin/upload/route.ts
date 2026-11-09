import { createWriteStream } from "node:fs";
import { mkdir, rename, unlink } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifyToken } from "@/lib/auth";
import { resolveUploadPath, storageMode } from "@/lib/storage";
import { ACCEPT, KEY_PATTERN, MAX_UPLOAD_MB, MIME_BY_EXT, type UploadKind } from "@/lib/uploads";

/** Recebe o arquivo do painel no modo de armazenamento local (no modo S3 o upload vai direto ao bucket). */
export async function PUT(request: NextRequest) {
  if (!(await verifyToken(request.cookies.get(SESSION_COOKIE)?.value))) {
    return Response.json({ error: "não autorizado" }, { status: 401 });
  }
  if (storageMode !== "local") {
    return Response.json({ error: "upload local desativado" }, { status: 400 });
  }

  const key = request.nextUrl.searchParams.get("key") ?? "";
  if (!KEY_PATTERN.test(key)) return Response.json({ error: "nome de arquivo inválido" }, { status: 400 });
  const [kind] = key.split("/") as [UploadKind];
  const mime = MIME_BY_EXT[key.split(".").pop() ?? ""];
  if (!mime || !ACCEPT[kind]?.includes(mime)) return Response.json({ error: "formato não aceito" }, { status: 415 });

  const max = MAX_UPLOAD_MB * 1024 * 1024;
  if (Number(request.headers.get("content-length") ?? 0) > max) {
    return Response.json({ error: `arquivo maior que ${MAX_UPLOAD_MB} MB` }, { status: 413 });
  }
  if (!request.body) return Response.json({ error: "arquivo vazio" }, { status: 400 });

  const dest = resolveUploadPath(key);
  const tmp = `${dest}.part`;
  await mkdir(path.dirname(dest), { recursive: true });

  let received = 0;
  const limit = new Transform({
    transform(chunk: Buffer, _enc, cb) {
      received += chunk.length;
      cb(received > max ? new Error("limite excedido") : null, chunk);
    },
  });

  try {
    await pipeline(Readable.fromWeb(request.body as WebReadableStream), limit, createWriteStream(tmp));
    await rename(tmp, dest);
  } catch (err) {
    await unlink(tmp).catch(() => {});
    const tooBig = err instanceof Error && err.message === "limite excedido";
    return Response.json(
      { error: tooBig ? `arquivo maior que ${MAX_UPLOAD_MB} MB` : "falha ao salvar o arquivo" },
      { status: tooBig ? 413 : 500 },
    );
  }

  return Response.json({ ok: true, url: `/uploads/${key}` });
}
