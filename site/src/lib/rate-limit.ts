import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { readPrivateJson, writePrivateJson } from "./storage";

/**
 * Limite de tentativas com três camadas:
 *
 * 1. por IP: poucas falhas seguidas bloqueiam aquele endereço, e cada novo bloqueio dura o dobro do anterior;
 * 2. global: muitas falhas somando todos os IPs bloqueiam a ação para todo mundo por um tempo. É o que segura
 *    um ataque distribuído ou alguém falsificando o cabeçalho de IP para parecer vários visitantes;
 * 3. o estado fica em memória e também é gravado no armazenamento do site (melhor esforço), para não zerar
 *    quando o servidor reinicia nem variar entre instâncias em hospedagem serverless.
 */

type Entry = { n: number; first: number; until: number; strikes: number };
type State = Record<string, Entry>;

export type Limit = {
  /** nome do balde ("login", "contato") */
  name: string;
  /** falhas permitidas por IP dentro da janela */
  max: number;
  windowMs: number;
  /** duração do primeiro bloqueio; dobra a cada reincidência, até maxLockMs */
  lockMs: number;
  maxLockMs: number;
  /** falhas somando todos os IPs antes do bloqueio geral (0 desliga) */
  globalMax: number;
  /** grava no armazenamento para sobreviver a reinícios */
  persist: boolean;
};

const FILE = "security.json";
let state: State = {};
let loaded = false;
let loading: Promise<void> | null = null;

async function load() {
  if (loaded) return;
  loading ??= (async () => {
    const stored = await readPrivateJson<State>(FILE);
    // o que já está em memória (falhas desta instância) prevalece sobre o que foi lido
    if (stored && typeof stored === "object") state = { ...stored, ...state };
    loaded = true;
  })();
  await loading;
}

function prune(now: number) {
  for (const [k, e] of Object.entries(state)) {
    // some depois de um dia sem atividade (o histórico de reincidência dura esse tempo)
    if (now - e.first > 24 * 60 * 60_000 && now > e.until) delete state[k];
  }
}

let saving: Promise<void> = Promise.resolve();
function save() {
  const snapshot = JSON.stringify(state);
  // em série, para uma gravação antiga não sobrescrever uma nova
  saving = saving.then(() => writePrivateJson(FILE, JSON.parse(snapshot))).catch(() => {});
  return saving;
}

/** IP de quem chamou. Cabeçalhos definidos pela hospedagem vêm primeiro: o visitante não consegue falsificá-los. */
export async function clientIp() {
  const h = await headers();
  return (
    h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("cf-connecting-ip") ||
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}

// o IP nunca é gravado em texto puro
const keyOf = (limit: Limit, ip: string) =>
  `${limit.name}:${createHash("sha256").update(`${process.env.AUTH_SECRET ?? ""}:${ip}`).digest("hex").slice(0, 24)}`;
const globalKey = (limit: Limit) => `${limit.name}:*`;

/** Segundos que faltam para liberar (0 = liberado). */
export async function lockedFor(limit: Limit, ip: string) {
  await load();
  const now = Date.now();
  const until = Math.max(state[keyOf(limit, ip)]?.until ?? 0, state[globalKey(limit)]?.until ?? 0);
  return until > now ? Math.ceil((until - now) / 1000) : 0;
}

function bump(limit: Limit, key: string, max: number, now: number, escalate: boolean) {
  const prev = state[key];
  const fresh = !prev || now - prev.first > limit.windowMs;
  const e: Entry = fresh
    ? { n: 1, first: now, until: prev?.until ?? 0, strikes: prev?.strikes ?? 0 }
    : { ...prev, n: prev.n + 1 };
  if (e.n >= max) {
    // o bloqueio geral não dobra: um ataque longo não pode deixar o dono trancado para fora por um dia
    e.until = now + (escalate ? Math.min(limit.maxLockMs, limit.lockMs * 2 ** e.strikes) : limit.lockMs);
    e.strikes += 1;
    e.n = 0;
    e.first = now;
  }
  state[key] = e;
  return e.until > now;
}

/** Registra uma falha (ou um uso, para ações limitadas por quantidade). Retorna true se passou a ficar bloqueado. */
export async function registerHit(limit: Limit, ip: string) {
  await load();
  const now = Date.now();
  prune(now);
  const lockedIp = bump(limit, keyOf(limit, ip), limit.max, now, true);
  const lockedAll = limit.globalMax > 0 && bump(limit, globalKey(limit), limit.globalMax, now, false);
  if (limit.persist) await save();
  return lockedIp || lockedAll;
}

/** Acertou a senha: zera as falhas daquele IP (o contador global continua, de propósito). */
export async function clearHits(limit: Limit, ip: string) {
  await load();
  if (!state[keyOf(limit, ip)]) return;
  delete state[keyOf(limit, ip)];
  if (limit.persist) await save();
}

export const LOGIN_LIMIT: Limit = {
  name: "login",
  max: 5,
  windowMs: 15 * 60_000,
  lockMs: 15 * 60_000,
  maxLockMs: 24 * 60 * 60_000,
  globalMax: 30,
  persist: true,
};

/** Formulário de contato: 5 mensagens a cada 10 minutos por IP, 60 no total. Só em memória. */
export const CONTACT_LIMIT: Limit = {
  name: "contato",
  max: 5,
  windowMs: 10 * 60_000,
  lockMs: 10 * 60_000,
  maxLockMs: 60 * 60_000,
  globalMax: 60,
  persist: false,
};

export const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
