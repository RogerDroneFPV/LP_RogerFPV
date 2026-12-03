/**
 * Conteúdo editável pelo painel. Tudo que o Roger pode trocar sem mexer no código
 * mora aqui; o resto (textos fixos) fica nos componentes.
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
  /** Trecho de 8s leve usado no topo no computador (opcional, cai no `src`) */
  hero?: string;
  poster?: string;
};

export type Photo = {
  id: string;
  src: string;
  alt: string;
  /** foto deitada (paisagem): o card da galeria fica mais largo */
  wide?: boolean;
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

/** Um dos vídeos que se alternam no topo, com o texto que aparece sobre ele. */
export type HeroClip = {
  id: string;
  /** texto curto que aparece no canto do vídeo (ex.: "Casamentos") */
  label: string;
  src: string;
  /** versão leve para celular (opcional, cai no `src`) */
  mobile?: string;
  poster?: string;
};

export type SiteContent = {
  hero: {
    headline: string;
    subheadline: string;
    clips: HeroClip[];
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
  hero: `/media/videos/${name}-hero.mp4`,
  poster: `/media/videos/${name}.webp`,
});

/** Trecho leve de 8s de cada vídeo (o topo só mostra alguns segundos de cada um). */
const clip = (id: string, label: string, name: string): HeroClip => ({
  id,
  label,
  src: `/media/videos/${name}-hero.mp4`,
  mobile: `/media/videos/${name}-mobile.mp4`,
  poster: `/media/videos/${name}.webp`,
});

export const defaultContent: SiteContent = {
  hero: {
    headline: "Imagens aéreas que fazem seu projeto decolar.",
    subheadline:
      "Drones FPV e estabilizados para eventos, casamentos, esportes e marcas. Base em Ariquemes (RO), voando por todo o Brasil.",
    // shows vão para o fim, para o topo não parecer só de eventos logo de cara
    clips: [
      clip("h1", "Voo FPV", "hero"),
      clip("h2", "Casamentos", "casamento"),
      clip("h3", "Pré-wedding", "pre-wedding"),
      clip("h4", "Cachoeiras e cânions", "cachoeira"),
      clip("h5", "Festas", "festa"),
      clip("h6", "Turismo", "paisagem"),
      clip("h7", "Shows ao vivo", "shows"),
    ],
  },
  about: {
    photo: "/media/fotos/roger-sobre.webp",
  },
  portfolio: [
    { id: "shows", title: "Show ao vivo", category: "Eventos", ...v("shows") },
    {
      id: "casamento",
      title: "Cerimônia ao ar livre",
      category: "Casamentos",
      ...v("casamento"),
    },
    {
      id: "pre-wedding",
      title: "Pré-wedding no rio",
      category: "Pré-wedding",
      ...v("pre-wedding"),
    },
    {
      id: "cachoeira",
      title: "Cachoeiras e cânions",
      category: "Turismo",
      ...v("cachoeira"),
    },
    {
      id: "festa",
      title: "Festa de casamento",
      category: "Casamentos",
      ...v("festa"),
    },
    { id: "paisagem", title: "Mirante", category: "Turismo", ...v("paisagem") },
  ],
  // no máximo 8 fotos, alternando Roger em ação e equipamentos
  gallery: [
    { id: "f1", src: "/media/fotos/roger-retrato.webp", alt: "Roger Santos sorrindo com a mochila de equipamentos", wide: true },
    { id: "f2", src: "/media/fotos/roger-cinelog-mao.webp", alt: "Roger segurando o Cinelog 2.5 e o rádio" },
    { id: "f3", src: "/media/fotos/volador-35.webp", alt: "Drone FPV Volador 3.5", wide: true },
    { id: "f4", src: "/media/fotos/roger-mochila.webp", alt: "Roger de costas com a mochila de drones" },
    { id: "f5", src: "/media/fotos/roger-cinewhoop-voo.webp", alt: "Roger pilotando um cinewhoop em voo baixo", wide: true },
    { id: "f6", src: "/media/fotos/radiomaster-detalhe.webp", alt: "Detalhe do rádio Radiomaster" },
    { id: "f7", src: "/media/fotos/cinelog-25.webp", alt: "Cinewhoop Cinelog 2.5", wide: true },
    { id: "f8", src: "/media/fotos/roger-ponte.webp", alt: "Roger pilotando sobre a ponte", wide: true },
  ],

  // Depoimentos chegam depois (o Roger vai mandar pelo Drive) — cadastrar pelo painel.
  testimonials: [],
  clients: [
    { id: "c1", name: "RG Produções" },
    { id: "c2", name: "Buritis Agora" },
  ],
};

/** Garante que conteúdo salvo de versões antigas não quebre o site se faltar algum campo. */
export function withDefaults(
  stored: Partial<SiteContent> | null | undefined,
): SiteContent {
  if (!stored) return defaultContent;
  // conteúdo salvo por versões antigas pode ter campos que não existem mais (ex.: "services"): ficam de fora
  const { services: _old, ...rest } = stored as Partial<SiteContent> & { services?: unknown };
  void _old;
  return {
    ...defaultContent,
    ...rest,
    // campos antigos do topo (video, poster...) ficam de fora; sem clipes salvos, usa os padrão
    hero: {
      headline: stored.hero?.headline || defaultContent.hero.headline,
      subheadline: stored.hero?.subheadline || defaultContent.hero.subheadline,
      clips: stored.hero?.clips?.length ? stored.hero.clips : defaultContent.hero.clips,
    },
    about: { ...defaultContent.about, ...stored.about },
  };
}
