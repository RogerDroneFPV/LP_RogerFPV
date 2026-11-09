"use server";

import { headers } from "next/headers";
import {
  checkCredentials,
  clearFailures,
  createSession,
  destroySession,
  isAuthenticated,
  isLocked,
  registerFailure,
} from "@/lib/auth";
import { sanitizeContent } from "@/lib/content-validate";
import type { SiteContent } from "@/lib/content";
import { createUploadTarget, getContent, saveContent, type UploadTarget } from "@/lib/storage";
import { ACCEPT, buildKey, MAX_MB, MAX_UPLOAD_MB, UPLOAD_KINDS, type UploadKind } from "@/lib/uploads";

/** `user` volta para o formulário: o React limpa os campos depois de cada envio. */
export type LoginState = { error?: string; ok?: boolean; user?: string };

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const ip = await clientIp();
  const user = String(formData.get("user") ?? "");
  const password = String(formData.get("password") ?? "");
  if (isLocked(ip)) return { error: "Muitas tentativas. Aguarde 15 minutos e tente de novo.", user };

  if (!checkCredentials(user, password)) {
    registerFailure(ip);
    return { error: "Usuário ou senha incorretos.", user };
  }
  clearFailures(ip);
  await createSession();
  return { ok: true };
}

export async function logout() {
  await destroySession();
}

/**
 * O painel só pode SUBSTITUIR arquivos de itens que já existem no portfólio e na galeria.
 * Topo, Sobre, clientes, textos, quantidade e ordem dos itens vêm sempre do conteúdo atual.
 */
export async function saveSiteContent(content: unknown): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAuthenticated())) return { ok: false, error: "Sessão expirada. Entre de novo." };
  const sent = sanitizeContent(content);
  if (!sent) return { ok: false, error: "Conteúdo inválido. Recarregue a página e tente de novo." };
  const current = await getContent();
  const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]));
  const sentVideos = byId(sent.portfolio);
  const sentPhotos = byId(sent.gallery);
  const clean: SiteContent = {
    ...current,
    portfolio: current.portfolio.map((p) => {
      const n = sentVideos.get(p.id);
      if (!n || n.src === p.src) return p;
      // vídeo novo: o preview curto antigo não vale mais, o card usa o próprio vídeo
      return { ...p, src: n.src, poster: n.poster, preview: undefined, mobile: undefined };
    }),
    gallery: current.gallery.map((g) => {
      const n = sentPhotos.get(g.id);
      return n && n.src !== g.src ? { ...g, src: n.src, wide: n.wide } : g;
    }),
  };
  try {
    await saveContent(clean);
    return { ok: true };
  } catch (err) {
    console.error("[admin] falha ao salvar", err);
    return { ok: false, error: "Não consegui salvar. Tente de novo em instantes." };
  }
}

export async function requestUpload(
  kind: UploadKind,
  filename: string,
  contentType: string,
  size: number,
): Promise<UploadTarget | { error: string }> {
  if (!(await isAuthenticated())) return { error: "Sessão expirada. Entre de novo." };
  if (!UPLOAD_KINDS.includes(kind)) return { error: "Tipo de upload inválido." };
  if (!ACCEPT[kind].includes(contentType)) {
    return { error: kind === "fotos" ? "Só aceitamos fotos em .webp." : "Só aceitamos vídeos em .mp4 ou .webm." };
  }
  const limit = Math.min(MAX_MB[kind], MAX_UPLOAD_MB);
  if (size > limit * 1024 * 1024) return { error: `Arquivo maior que ${limit} MB.` };
  return createUploadTarget(buildKey(kind, filename), contentType);
}
