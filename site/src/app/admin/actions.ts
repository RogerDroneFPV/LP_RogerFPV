"use server";

import { checkCredentials, createSession, destroySession, isAuthenticated } from "@/lib/auth";
import { clearHits, clientIp, lockedFor, LOGIN_LIMIT, registerHit, wait } from "@/lib/rate-limit";
import { sanitizeContent } from "@/lib/content-validate";
import type { SiteContent } from "@/lib/content";
import { createUploadTarget, getContent, saveContent, sweepUploads, type UploadTarget, usedUploads } from "@/lib/storage";
import { ACCEPT, buildKey, MAX_MB, MAX_UPLOAD_MB, UPLOAD_KINDS, type UploadKind } from "@/lib/uploads";

/** `user` volta para o formulário: o React limpa os campos depois de cada envio. */
export type LoginState = { error?: string; ok?: boolean; user?: string };

const lockMessage = (seconds: number) =>
  `Muitas tentativas. Aguarde ${seconds > 90 ? `${Math.ceil(seconds / 60)} minutos` : "1 minuto"} e tente de novo.`;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const ip = await clientIp();
  // campos longos demais nem são comparados
  const user = String(formData.get("user") ?? "").slice(0, 200);
  const password = String(formData.get("password") ?? "").slice(0, 200);

  const locked = await lockedFor(LOGIN_LIMIT, ip);
  if (locked) return { error: lockMessage(locked), user };

  // toda tentativa demora um pouco (com variação): atrasa ataques de força bruta
  // e não deixa medir pelo tempo se o usuário ou a senha chegaram perto
  await wait(500 + Math.random() * 400);

  if (!checkCredentials(user, password)) {
    const nowLocked = await registerHit(LOGIN_LIMIT, ip);
    console.warn("[admin] tentativa de login recusada");
    if (nowLocked) return { error: lockMessage(await lockedFor(LOGIN_LIMIT, ip)), user };
    return { error: "Usuário ou senha incorretos.", user };
  }
  await clearHits(LOGIN_LIMIT, ip);
  await createSession();
  return { ok: true };
}

export async function logout() {
  await destroySession();
}

/** Só aceita arquivos do próprio site: enviados pelo painel (/uploads ou o bucket) ou os originais (/media). */
function isOwnMedia(src: string) {
  if (/^\/(uploads|media)\/[a-z0-9/_.-]+$/i.test(src) && !src.includes("..")) return true;
  const bucket = (process.env.S3_PUBLIC_URL ?? "").replace(/\/$/, "");
  return Boolean(bucket) && src.startsWith(`${bucket}/`) && !src.includes("..");
}

/**
 * O painel pode trocar os vídeos e textos do topo, os vídeos e textos do portfólio e as fotos da galeria,
 * sempre em itens que já existem. Sobre, clientes, quantidade e ordem dos itens vêm do conteúdo atual.
 * Texto deixado em branco mantém o texto atual.
 */
export async function saveSiteContent(content: unknown): Promise<{ ok: boolean; error?: string }> {
  if (!(await isAuthenticated())) return { ok: false, error: "Sessão expirada. Entre de novo." };
  const sent = sanitizeContent(content);
  if (!sent) return { ok: false, error: "Conteúdo inválido. Recarregue a página e tente de novo." };
  const current = await getContent();
  const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]));
  const sentClips = byId(sent.hero.clips);
  const sentVideos = byId(sent.portfolio);
  const sentPhotos = byId(sent.gallery);
  const poster = (p?: string) => (p && isOwnMedia(p) ? p : undefined);
  const clean: SiteContent = {
    ...current,
    hero: {
      headline: sent.hero.headline || current.hero.headline,
      subheadline: sent.hero.subheadline || current.hero.subheadline,
      clips: current.hero.clips.map((h) => {
        const n = sentClips.get(h.id);
        if (!n) return h;
        const label = n.label || h.label;
        if (n.src === h.src || !isOwnMedia(n.src)) return { ...h, label };
        // vídeo novo: a versão leve de celular antiga não vale mais
        return { ...h, label, src: n.src, poster: poster(n.poster), mobile: undefined };
      }),
    },
    portfolio: current.portfolio.map((p) => {
      const n = sentVideos.get(p.id);
      if (!n) return p;
      const texts = { title: n.title || p.title, category: n.category || p.category };
      if (n.src === p.src || !isOwnMedia(n.src)) return { ...p, ...texts };
      // vídeo novo: o preview curto antigo não vale mais, o card usa o próprio vídeo
      return { ...p, ...texts, src: n.src, poster: poster(n.poster), preview: undefined, mobile: undefined, hero: undefined };
    }),
    gallery: current.gallery.map((g) => {
      const n = sentPhotos.get(g.id);
      return n && n.src !== g.src && isOwnMedia(n.src) ? { ...g, src: n.src, wide: n.wide } : g;
    }),
  };
  try {
    await saveContent(clean);
    // o que deixou de ser usado entra na lixeira (apagado depois de 7 dias)
    await sweepUploads(clean, usedUploads(current));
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
  const key = buildKey(kind, filename);
  // entra na lixeira desde já: se o Roger enviar e não salvar, o arquivo some em 7 dias
  await sweepUploads(await getContent(), [key]);
  return createUploadTarget(key, contentType);
}
