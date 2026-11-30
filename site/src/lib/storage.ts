import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { type SiteContent, withDefaults } from "./content";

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

export const STORAGE_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.STORAGE_DIR ?? "./storage");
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
    hero: { ...c.hero, video: m(c.hero.video), videoMobile: m(c.hero.videoMobile), videoDesktop: m(c.hero.videoDesktop), poster: m(c.hero.poster) },
    about: { ...c.about, photo: m(c.about.photo) },
    portfolio: c.portfolio.map((p) => ({ ...p, src: m(p.src), preview: m(p.preview), mobile: m(p.mobile), hero: m(p.hero), poster: m(p.poster) })),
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
