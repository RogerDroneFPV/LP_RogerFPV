/**
 * Envia os vídeos e fotos padrão (public/media/**) para o bucket R2/S3, no mesmo caminho (media/...),
 * para o site servir a mídia de lá (variável MEDIA_URL). Pula arquivos que já estão no bucket com o mesmo tamanho.
 *
 * Uso (na pasta site/, com as variáveis S3_* preenchidas no .env.local):
 *   node --env-file=.env.local scripts/upload-media.mjs
 */
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const { S3_BUCKET, S3_ENDPOINT, S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = process.env;
if (!S3_BUCKET || !S3_ENDPOINT || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) {
  console.error("Faltam variáveis S3_* no .env.local (S3_BUCKET, S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY).");
  process.exit(1);
}

const client = new S3Client({
  region: S3_REGION ?? "auto",
  endpoint: S3_ENDPOINT,
  credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY },
});

const TYPES = { ".mp4": "video/mp4", ".webm": "video/webm", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
const root = path.resolve("public");

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(full);
    else yield full;
  }
}

let sent = 0, skipped = 0;
for await (const file of walk(path.join(root, "media"))) {
  const key = path.relative(root, file).split(path.sep).join("/"); // media/videos/x.mp4
  const size = (await stat(file)).size;
  try {
    const head = await client.send(new HeadObjectCommand({ Bucket: S3_BUCKET, Key: key }));
    if (head.ContentLength === size) {
      skipped++;
      continue;
    }
  } catch {}
  await client.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
      Body: await readFile(file),
      ContentType: TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream",
      // os arquivos padrão não mudam de conteúdo com o mesmo nome
      CacheControl: "public, max-age=2592000, stale-while-revalidate=604800",
    }),
  );
  sent++;
  console.log(`enviado  ${key}  (${(size / 1e6).toFixed(1)} MB)`);
}
console.log(`\nPronto: ${sent} enviado(s), ${skipped} já estavam no bucket.`);
