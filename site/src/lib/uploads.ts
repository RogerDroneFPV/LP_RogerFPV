export const UPLOAD_KINDS = ["videos", "fotos", "logos"] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];

// Só formatos leves: fotos em WebP, vídeos em MP4 (H.264) ou WebM. A capa do vídeo é gerada em WebP.
export const ACCEPT: Record<UploadKind, string[]> = {
  videos: ["video/mp4", "video/webm", "image/webp"],
  fotos: ["image/webp"],
  logos: ["image/webp"],
};

/** Sites gratuitos sugeridos ao Roger quando o arquivo vem em outro formato. */
export const CONVERTERS = {
  foto: { name: "Squoosh", url: "https://squoosh.app" },
  video: { name: "CloudConvert", url: "https://cloudconvert.com/mp4-converter" },
};

export const MAX_UPLOAD_MB = Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB ?? 300);

/** Limite por tipo, para o site continuar leve em qualquer celular. */
export const MAX_MB: Record<UploadKind, number> = { fotos: 5, videos: 80, logos: 2 };

export const KEY_PATTERN = /^(videos|fotos|logos)\/[a-z0-9][a-z0-9-]*\.[a-z0-9]{2,5}$/;

export function buildKey(kind: UploadKind, filename: string) {
  const dot = filename.lastIndexOf(".");
  const ext = (dot > -1 ? filename.slice(dot + 1) : "bin").toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
  const base = (dot > -1 ? filename.slice(0, dot) : filename)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${kind}/${Date.now().toString(36)}-${base || "arquivo"}.${ext}`;
}

export const MIME_BY_EXT: Record<string, string> = {
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  svg: "image/svg+xml",
};
