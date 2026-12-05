import "server-only";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { type SiteContent, withDefaults } from "./content";
import { KEY_PATTERN } from "./uploads";

/**
 * Dois modos, escolhidos por variável de ambiente:
 *
 * - local (padrão): conteúdo em STORAGE_DIR/content.json e uploads em STORAGE_DIR/uploads.
 *   Serve para VPS / hospedagem Node com disco persistente.
 * - s3: qualquer storage compatível com S3 (Cloudflare R2 recomendado — sem custo de banda).
 *   Necessário em hospedagem serverless (Vercel), onde o disco não persiste.
 *   O navegador do admin envia o arquivo direto para o bucket via URL pré-assinada.
 */

export type UploadTarget = {
  uploadUrl: string;
  publicUrl: string;
  headers: Record<string, string>;
};

const CONTENT_KEY = "content.json";

const useS3 = Boolean(process.env.S3_BUCKET);

// ---------------------------------------------------------------- local

// "~/pasta" aponta para a pasta pessoal da conta no servidor. Na Hostinger a pasta do app é
// refeita a cada atualização; a pessoal não, então as fotos e vídeos do painel ficam lá (STORAGE_DIR=~/roger-storage).
const rawStorageDir = process.env.STORAGE_DIR ?? "./storage";
export const STORAGE_DIR = path.resolve(
  /*turbopackIgnore: true*/ rawStorageDir.startsWith("~/") ? path.join(homedir(), rawStorageDir.slice(2)) : rawStorageDir,
);
export const UPLOADS_DIR = path.join(STORAGE_DIR, "uploads");

async function readLocal(): Promise<Partial<SiteContent> | null> {
  try {
    return JSON.parse(await readFile(path.join(STORAGE_DIR, CONTENT_KEY), "utf8"));
  } catch {
    return null;
  }
}

async function writeLocal(content: SiteContent) {
  await mkdir(STORAGE_DIR, { recursive: true });
  const file = path.join(STORAGE_DIR, CONTENT_KEY);
  // escreve em arquivo temporário e renomeia, para nunca deixar um JSON pela metade
  await writeFile(`${file}.tmp`, JSON.stringify(content, null, 2));
  await rename(`${file}.tmp`, file);
}

/** Resolve um caminho de upload garantindo que não escape da pasta de uploads. */
export function resolveUploadPath(key: string) {
  const full = path.resolve(UPLOADS_DIR, key);
  if (!full.startsWith(UPLOADS_DIR + path.sep)) throw new Error("caminho inválido");
  return full;
}

// ---------------------------------------------------------------- mídia padrão fora da hospedagem

/**
 * Com MEDIA_URL definido (ex.: o endereço público do bucket R2), os vídeos e fotos padrão (/media/...)
 * passam a ser servidos de lá em vez da hospedagem. Os vídeos são a maior parte do tráfego do site e o R2
 * não cobra banda; na Netlify grátis cada GB consome créditos. Vale só para a página pública: o conteúdo
 * salvo continua com "/media/...", então apagar MEDIA_URL volta tudo para a hospedagem sem quebrar nada.
 * Os arquivos precisam existir no bucket com o mesmo caminho (scripts/upload-media.mjs envia).
 */
export function withMediaHost(c: SiteContent): SiteContent {
  const base = (process.env.MEDIA_URL ?? "").replace(/\/$/, "");
  if (!base) return c;
  const m = <T extends string | undefined>(s: T): T => (s?.startsWith("/media/") ? `${base}${s}` : s) as T;
  return {
    ...c,
    hero: { ...c.hero, clips: c.hero.clips.map((h) => ({ ...h, src: m(h.src), mobile: m(h.mobile), poster: m(h.poster) })) },
    about: { ...c.about, photo: m(c.about.photo) },
    portfolio: c.portfolio.map((p) => ({ ...p, src: m(p.src), preview: m(p.preview), poster: m(p.poster) })),
    gallery: c.gallery.map((g) => ({ ...g, src: m(g.src) })),
    clients: c.clients.map((cl) => ({ ...cl, logo: m(cl.logo) })),
  };
}

// ---------------------------------------------------------------- s3

let s3: S3Client | null = null;
function client() {
  s3 ??= new S3Client({
    region: process.env.S3_REGION ?? "auto",
    endpoint: process.env.S3_ENDPOINT,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
    },
  });
  return s3;
}

const publicBase = () => (process.env.S3_PUBLIC_URL ?? "").replace(/\/$/, "");

async function readS3(): Promise<Partial<SiteContent> | null> {
  try {
    const res = await client().send(new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: CONTENT_KEY }));
    return JSON.parse((await res.Body?.transformToString()) ?? "null");
  } catch {
    return null;
  }
}

async function writeS3(content: SiteContent) {
  await client().send(
    new PutObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: CONTENT_KEY,
      Body: JSON.stringify(content, null, 2),
      ContentType: "application/json",
      CacheControl: "no-store",
    }),
  );
}

// ---------------------------------------------------------------- dados internos

/**
 * Pequenos arquivos de controle (ex.: tentativas de login). No modo local ficam fora da pasta de uploads,
 * então não são servidos pelo site. Nunca lançam erro: se o disco for somente leitura, o chamador segue em memória.
 */
export async function readPrivateJson<T>(name: string): Promise<T | null> {
  try {
    if (useS3) {
      const res = await client().send(new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: `_interno/${name}` }));
      return JSON.parse((await res.Body?.transformToString()) ?? "null");
    }
    return JSON.parse(await readFile(path.join(STORAGE_DIR, name), "utf8"));
  } catch {
    return null;
  }
}

export async function writePrivateJson(name: string, data: unknown) {
  try {
    const body = JSON.stringify(data);
    if (useS3) {
      await client().send(
        new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: `_interno/${name}`, Body: body, ContentType: "application/json", CacheControl: "no-store" }),
      );
      return;
    }
    await mkdir(STORAGE_DIR, { recursive: true });
    const file = path.join(STORAGE_DIR, name);
    await writeFile(`${file}.tmp`, body);
    await rename(`${file}.tmp`, file);
  } catch {
    // melhor esforço
  }
}

// ---------------------------------------------------------------- api

// Cache curto em memória: o site lê o conteúdo a cada visita e o S3 cobra/demora por leitura.
let memo: { at: number; value: SiteContent } | null = null;
const MEMO_MS = useS3 ? 30_000 : 2_000;

export async function getContent(): Promise<SiteContent> {
  if (memo && Date.now() - memo.at < MEMO_MS) return memo.value;
  const value = withDefaults(useS3 ? await readS3() : await readLocal());
  memo = { at: Date.now(), value };
  return value;
}

export async function saveContent(content: SiteContent) {
  const next = { ...content, updatedAt: new Date().toISOString() };
  await (useS3 ? writeS3(next) : writeLocal(next));
  memo = { at: Date.now(), value: next };
}

export async function createUploadTarget(key: string, contentType: string): Promise<UploadTarget> {
  if (useS3) {
    const uploadUrl = await getSignedUrl(
      client(),
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      }),
      { expiresIn: 60 * 30 },
    );
    return { uploadUrl, publicUrl: `${publicBase()}/${key}`, headers: { "Content-Type": contentType } };
  }
  return {
    uploadUrl: `/api/admin/upload?key=${encodeURIComponent(key)}`,
    publicUrl: `/uploads/${key}`,
    headers: { "Content-Type": contentType },
  };
}

export const storageMode = useS3 ? "s3" : "local";

// ---------------------------------------------------------------- limpeza de arquivos substituídos

/**
 * Quando o Roger troca uma foto ou vídeo, o arquivo antigo deixa de aparecer no site mas continuaria no
 * armazenamento. A "lixeira" (_interno/lixeira.json) guarda quando cada arquivo enviado pelo painel deixou
 * de ser usado; passados 7 dias ele é apagado. Envios que nunca chegaram a ser salvos entram na mesma conta.
 * Só toca em arquivos enviados pelo painel (videos/, fotos/, logos/), nunca nos originais em /media.
 */
const TRASH_FILE = "lixeira.json";
const TRASH_MS = 7 * 24 * 60 * 60_000;

function uploadKey(src: string | undefined): string | null {
  if (!src) return null;
  const base = publicBase();
  const key = src.startsWith("/uploads/") ? src.slice("/uploads/".length) : base && src.startsWith(`${base}/`) ? src.slice(base.length + 1) : null;
  return key && KEY_PATTERN.test(key) ? key : null;
}

/** Arquivos enviados pelo painel que o conteúdo usa hoje. */
export function usedUploads(c: SiteContent): Set<string> {
  const srcs = [
    ...c.hero.clips.flatMap((h) => [h.src, h.mobile, h.poster]),
    c.about.photo,
    ...c.portfolio.flatMap((p) => [p.src, p.preview, p.poster]),
    ...c.gallery.map((g) => g.src),
    ...c.clients.map((cl) => cl.logo),
  ];
  return new Set(srcs.map(uploadKey).filter((k): k is string => !!k));
}

async function deleteUpload(key: string) {
  if (useS3) await client().send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }));
  else await unlink(resolveUploadPath(key)).catch((e: NodeJS.ErrnoException) => { if (e.code !== "ENOENT") throw e; });
}

/**
 * Coloca na lixeira os `candidates` que o conteúdo não usa, tira dela os que voltaram a ser usados
 * e apaga de vez os que estão lá há mais de 7 dias. Nunca lança erro: limpeza é melhor esforço.
 */
export async function sweepUploads(content: SiteContent, candidates: Iterable<string> = []) {
  try {
    const trash = (await readPrivateJson<Record<string, number>>(TRASH_FILE)) ?? {};
    const used = usedUploads(content);
    const now = Date.now();
    for (const k of candidates) if (KEY_PATTERN.test(k) && !used.has(k)) trash[k] ??= now;
    for (const k of Object.keys(trash)) {
      if (used.has(k) || !KEY_PATTERN.test(k)) delete trash[k];
      else if (now - trash[k] > TRASH_MS) {
        try {
          await deleteUpload(k);
          delete trash[k];
        } catch (err) {
          console.error("[admin] não consegui apagar arquivo antigo", k, err);
        }
      }
    }
    await writePrivateJson(TRASH_FILE, trash);
  } catch (err) {
    console.error("[admin] falha na limpeza de arquivos", err);
  }
}
