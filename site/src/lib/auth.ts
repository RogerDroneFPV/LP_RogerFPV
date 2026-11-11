import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "rfpv_session";
/** A sessão vale 3 dias; depois disso o painel pede a senha de novo. */
const SESSION_HOURS = 72;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET ausente ou curto (mínimo 32 caracteres)");
  return new TextEncoder().encode(s);
}

function safeEqual(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function checkCredentials(user: string, password: string) {
  const u = process.env.ADMIN_USER;
  const p = process.env.ADMIN_PASSWORD;
  if (!u || !p) return false;
  // senha fraca no servidor não entra: evita um painel "protegido" por 1234
  if (p.length < 10) {
    console.error("[admin] ADMIN_PASSWORD tem menos de 10 caracteres; login bloqueado até trocar por uma senha forte");
    return false;
  }
  // avalia os dois sempre, para não vazar qual campo errou pelo tempo de resposta
  const okUser = safeEqual(user, u);
  const okPass = safeEqual(password, p);
  return okUser && okPass;
}

/**
 * "Impressão digital" do usuário e senha atuais, guardada dentro da sessão.
 * Trocar a senha (ou o usuário) no servidor muda esse valor e derruba todas as sessões antigas na hora.
 */
function credentialsFingerprint() {
  return createHmac("sha256", process.env.AUTH_SECRET ?? "")
    .update(`${process.env.ADMIN_USER ?? ""}\n${process.env.ADMIN_PASSWORD ?? ""}`)
    .digest("hex")
    .slice(0, 32);
}

export async function createSession() {
  const token = await new SignJWT({ role: "admin", cf: credentialsFingerprint() })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secret());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, // o JavaScript da página não consegue ler
    secure: process.env.NODE_ENV === "production", // só trafega por HTTPS
    sameSite: "strict", // nunca é enviado em requisições vindas de outros sites (CSRF)
    path: "/",
    maxAge: SESSION_HOURS * 60 * 60,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function verifyToken(token: string | undefined) {
  if (!token || token.length > 2048) return false;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    return payload.role === "admin" && typeof payload.cf === "string" && safeEqual(payload.cf, credentialsFingerprint());
  } catch {
    return false;
  }
}

export async function isAuthenticated() {
  return verifyToken((await cookies()).get(SESSION_COOKIE)?.value);
}

/**
 * Confere se a requisição veio do próprio site (cabeçalho Origin igual ao Host).
 * As Server Actions do Next já fazem isso sozinhas; as rotas de API precisam chamar.
 */
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
