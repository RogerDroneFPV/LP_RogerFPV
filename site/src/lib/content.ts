/**
 * Conteúdo editável pelo painel. Tudo que o Roger pode trocar sem mexer no código
 * mora aqui; o resto (textos fixos, serviços, frota) fica nos componentes.
 */

export type VideoItem = {
  id: string;
  title: string;
  category: string;
  /** Vídeo completo, abre no player */
  src: string;
  /** Loop curto e leve que toca no hover do card (opcional — cai no `src`) */
  preview?: string;
  /** Trecho de 8s em 960px usado no topo no celular (opcional, cai no `src`) */
  mobile?: string;
  poster?: string;
};

export type Photo = {
  id: string;
  src: string;
  alt: string;
};

export type Testimonial = {
  id: string;
  name: string;
  role: string;
  quote: string;
};

export type Client = {
  id: string;
  name: string;
  logo?: string;
};

export type SiteContent = {
  hero: {
    video: string;
    /** Versão mais leve para celular (opcional — cai no `video`) */
    videoMobile?: string;
    poster?: string;
    headline: string;
    subheadline: string;
  };
  about: {
    photo: string;
  };
  portfolio: VideoItem[];
  gallery: Photo[];
  testimonials: Testimonial[];
  clients: Client[];
  updatedAt?: string;
};

const v = (name: string) => ({
  src: `/media/videos/${name}.mp4`,
  preview: `/media/videos/${name}-preview.mp4`,
  mobile: `/media/videos/${name}-mobile.mp4`,
  poster: `/media/videos/${name}.webp`,
});

export const defaultContent: SiteContent = {
  hero: {
    video: "/media/videos/hero.mp4",
    videoMobile: "/media/videos/hero-mobile.mp4",
    poster: "/media/videos/hero.webp",
    headline: "Imagens aéreas que fazem seu projeto decolar.",
    subheadline:
      "Drones FPV e estabilizados para eventos, casamentos, esportes e marcas. Base em Ariquemes (RO), voando por todo o Brasil.",
  },
  about: {
    photo: "/media/fotos/roger-oculos.webp",
  },
  portfolio: [
    { id: "shows", title: "Show ao vivo", category: "Eventos", ...v("shows") },
    { id: "casamento", title: "Cerimônia ao ar livre", category: "Casamentos", ...v("casamento") },
    { id: "pre-wedding", title: "Pré-wedding no rio", category: "Pré-wedding", ...v("pre-wedding") },
    { id: "cachoeira", title: "Cachoeiras e cânions", category: "Turismo", ...v("cachoeira") },
    { id: "festa", title: "Festa de casamento", category: "Casamentos", ...v("festa") },
    { id: "paisagem", title: "Mirante", category: "Turismo", ...v("paisagem") },
  ],
  gallery: [
    { id: "g1", src: "/media/fotos/roger-cachoeira.webp", alt: "Roger pilotando em frente a uma cachoeira" },
    { id: "g2", src: "/media/fotos/fpv-5pol.webp", alt: "Drone FPV 5 polegadas com GoPro em campo aberto" },
    { id: "g3", src: "/media/fotos/cinewhoop-neon.webp", alt: "Cinewhoop com LED azul" },
    { id: "g4", src: "/media/fotos/drone-ceu.webp", alt: "Drone FPV em voo contra o céu" },
    { id: "g6", src: "/media/fotos/workshop.webp", alt: "Cinewhoop em voo indoor durante evento" },
    { id: "g7", src: "/media/fotos/dji-mini.webp", alt: "DJI Mini para captações estabilizadas" },
    { id: "g8", src: "/media/fotos/cinewhoop-mao.webp", alt: "Cinewhoop com câmera de cinema" },
    { id: "g9", src: "/media/fotos/roger-campo.webp", alt: "Roger pilotando em campo aberto" },
  ],
  // Depoimentos chegam depois (o Roger vai mandar pelo Drive) — cadastrar pelo painel.
  testimonials: [],
  clients: [
    { id: "c1", name: "RG Produções" },
    { id: "c2", name: "Buritis Agora" },
  ],
};

/** Garante que conteúdo salvo de versões antigas não quebre o site se faltar algum campo. */
export function withDefaults(stored: Partial<SiteContent> | null | undefined): SiteContent {
  if (!stored) return defaultContent;
  return {
    ...defaultContent,
    ...stored,
    hero: { ...defaultContent.hero, ...stored.hero },
    about: { ...defaultContent.about, ...stored.about },
  };
}
