import type { SiteContent } from "./content";

// O painel manda o objeto inteiro; aqui ele é reconstruído campo a campo para que nada
// além do formato esperado (nem HTML, nem URLs javascript:) chegue ao arquivo salvo.

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function url(v: unknown) {
  const s = str(v, 1000);
  return s.startsWith("/") || s.startsWith("https://") ? s : "";
}

function optUrl(v: unknown) {
  return url(v) || undefined;
}

const arr = (v: unknown, max: number): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x) => x && typeof x === "object").slice(0, max) : [];

const id = (v: unknown, i: number) => str(v, 60).replace(/[^a-z0-9-]/gi, "") || `item-${i}`;

export function sanitizeContent(input: unknown): SiteContent | null {
  if (!input || typeof input !== "object") return null;
  const c = input as Record<string, Record<string, unknown>>;
  const hero = c.hero ?? {};
  const about = c.about ?? {};

  const out: SiteContent = {
    hero: {
      headline: str(hero.headline, 120),
      subheadline: str(hero.subheadline, 300),
      clips: arr(hero.clips, 12).map((h, i) => ({
        id: id(h.id, i),
        label: str(h.label, 40),
        src: url(h.src),
        mobile: optUrl(h.mobile),
        poster: optUrl(h.poster),
      })),
    },
    about: { photo: url(about.photo) },
    portfolio: arr(c.portfolio, 24).map((p, i) => ({
      id: id(p.id, i),
      title: str(p.title, 80),
      category: str(p.category, 40),
      src: url(p.src),
      preview: optUrl(p.preview),
      mobile: optUrl(p.mobile),
      hero: optUrl(p.hero),
      poster: optUrl(p.poster),
    })),
    gallery: arr(c.gallery, 40).map((p, i) => ({ id: id(p.id, i), src: url(p.src), alt: str(p.alt, 160), wide: p.wide === true || undefined })),
    testimonials: arr(c.testimonials, 20).map((t, i) => ({
      id: id(t.id, i),
      name: str(t.name, 80),
      role: str(t.role, 80),
      quote: str(t.quote, 600),
    })),
    clients: arr(c.clients, 30).map((cl, i) => ({ id: id(cl.id, i), name: str(cl.name, 60), logo: optUrl(cl.logo) })),
  };

  // textos vazios não invalidam: quem salva (actions.ts) mantém o texto atual no lugar
  if (!out.about.photo) return null;
  out.hero.clips = out.hero.clips.filter((h) => h.src);
  out.portfolio = out.portfolio.filter((p) => p.src);
  out.gallery = out.gallery.filter((p) => p.src);
  out.testimonials = out.testimonials.filter((t) => t.name && t.quote);
  out.clients = out.clients.filter((cl) => cl.name);
  return out;
}
