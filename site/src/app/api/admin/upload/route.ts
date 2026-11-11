import { createWriteStream } from "node:fs";
import { mkdir, rename, unlink } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";
import type { NextRequest } from "next/server";
import { sameOrigin, SESSION_COOKIE, verifyToken } from "@/lib/auth";
import { resolveUploadPath, storageMode } from "@/lib/storage";
import { ACCEPT, KEY_PATTERN, MAX_UPLOAD_MB, MIME_BY_EXT, type UploadKind } from "@/lib/uploads";

/** O começo do arquivo precisa bater com o formato que a extensão diz ser (não basta renomear para .webp). */
function matchesSignature(head: Buffer, mime: string) {
  if (mime === "image/webp") return head.subarray(0, 4).toString("latin1") === "RIFF" && head.subarray(8, 12).toString("latin1") === "WEBP";
  if (mime === "video/mp4") return head.subarray(4, 8).toString("latin1") === "ftyp";
  if (mime === "video/webm") return head.readUInt32BE(0) === 0x1a45dfa3;
  return false;
}

/** Recebe o arquivo do painel no modo de armazenamento local (no modo S3 o upload vai direto ao bucket). */
export async function PUT(request: NextRequest) {
  // só o próprio painel pode enviar: outra página não consegue disparar o upload em nome de quem está logado
  if (!sameOrigin(request)) return Response.json({ error: "origem inválida" }, { status: 403 });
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
  let head = Buffer.alloc(0);
  let checked = false;
  const limit = new Transform({
    transform(chunk: Buffer, _enc, cb) {
      received += chunk.length;
      if (received > max) return cb(new Error("limite excedido"));
      if (!checked) {
        head = Buffer.concat([head, chunk.subarray(0, 12 - head.length)]);
        if (head.length >= 12) {
          checked = true;
          if (!matchesSignature(head, mime)) return cb(new Error("conteúdo inválido"));
        }
      }
      cb(null, chunk);
    },
    flush(cb) {
      // arquivo menor que o cabeçalho de qualquer formato aceito
      cb(checked ? null : new Error("conteúdo inválido"));
    },
  });

  try {
    await pipeline(Readable.fromWeb(request.body as WebReadableStream), limit, createWriteStream(tmp));
    await rename(tmp, dest);
  } catch (err) {
    await unlink(tmp).catch(() => {});
    const reason = err instanceof Error ? err.message : "";
    if (reason === "limite excedido") return Response.json({ error: `arquivo maior que ${MAX_UPLOAD_MB} MB` }, { status: 413 });
    if (reason === "conteúdo inválido") {
      return Response.json({ error: "O arquivo não é um .webp, .mp4 ou .webm de verdade. Converta e envie de novo." }, { status: 415 });
    }
    return Response.json({ error: "falha ao salvar o arquivo" }, { status: 500 });
  }

  return Response.json({ ok: true, url: `/uploads/${key}` });
}
