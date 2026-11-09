"use client";

import { requestUpload } from "@/app/admin/actions";
import type { UploadKind } from "@/lib/uploads";

export type Progress = (fraction: number) => void;

/** Envia o arquivo direto para o destino (disco do servidor ou bucket S3) com progresso. */
export async function uploadFile(file: Blob, filename: string, kind: UploadKind, onProgress?: Progress) {
  const target = await requestUpload(kind, filename, file.type, file.size);
  if ("error" in target) throw new Error(target.error);

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", target.uploadUrl);
    for (const [k, v] of Object.entries(target.headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let msg = `Falha no envio (${xhr.status}).`;
      try {
        msg = JSON.parse(xhr.responseText).error ?? msg;
      } catch {}
      reject(new Error(msg));
    };
    xhr.onerror = () => reject(new Error("Falha de conexão durante o envio."));
    xhr.send(file);
  });

  return target.publicUrl;
}

/** Reduz fotos WebP muito grandes para no máximo `max` px antes de enviar (continua WebP). */
export async function compressImage(file: File, max = 2000, quality = 0.85): Promise<{ blob: Blob; name: string }> {
  if (file.type === "image/svg+xml") return { blob: file, name: file.name };
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", quality));
  if (!blob) return { blob: file, name: file.name };
  return { blob, name: file.name.replace(/\.[^.]+$/, "") + ".webp" };
}

/**
 * Abre o vídeo localmente para (1) conferir se o navegador consegue tocá-lo — vídeos HEVC/H.265
 * de drone muitas vezes não tocam no Chrome/Firefox — e (2) capturar um frame para usar de capa.
 */
export function inspectVideo(file: File): Promise<{ playable: boolean; poster: Blob | null; width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    let done = false;
    const finish = (r: { playable: boolean; poster: Blob | null; width: number; height: number }) => {
      if (done) return;
      done = true;
      URL.revokeObjectURL(url);
      resolve(r);
    };
    const timeout = setTimeout(() => finish({ playable: false, poster: null, width: 0, height: 0 }), 15000);

    v.onerror = () => {
      clearTimeout(timeout);
      finish({ playable: false, poster: null, width: 0, height: 0 });
    };
    v.onloadedmetadata = () => {
      if (!v.videoWidth) {
        clearTimeout(timeout);
        return finish({ playable: false, poster: null, width: 0, height: 0 });
      }
      v.currentTime = Math.min(1.5, (v.duration || 2) / 2);
    };
    v.onseeked = () => {
      clearTimeout(timeout);
      const w = Math.min(1600, v.videoWidth);
      const h = Math.round((v.videoHeight / v.videoWidth) * w);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d")!.drawImage(v, 0, 0, w, h);
      canvas.toBlob((b) => finish({ playable: true, poster: b, width: v.videoWidth, height: v.videoHeight }), "image/webp", 0.75);
    };
    v.src = url;
  });
}

export function formatMB(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
