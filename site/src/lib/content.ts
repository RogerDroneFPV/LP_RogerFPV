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

/** Foto de um serviço (seção "Um drone certo para cada tipo de cena"). O texto é fixo; só a imagem troca. */
export type ServiceImage = {
  id: string;
  image: string;
};

/** Nome de cada serviço, na ordem em que aparece no site. */
export const SERVICE_TITLES: Record<string, string> = {
  eventos: "Eventos & Shows",
  casamentos: "Casamentos",
  esportes: "Esportes",
  propaganda: "Propaganda",
  institucional: "Institucional",
  imoveis: "Imóveis",
  agro: "Agro",
  obras: "Obras & Inspeção",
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
    /** Trecho de 8s leve para o topo no computador (opcional, cai no `video`) */
    videoDesktop?: string;
    poster?: string;
    headline: string;
    subheadline: string;
  };
  about: {
    photo: string;
  };
  portfolio: VideoItem[];
  gallery: Photo[];
  services: ServiceImage[];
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

export const defaultContent: SiteContent = {
  hero: {
    video: "/media/videos/hero.mp4",
    videoMobile: "/media/videos/hero-mobile.mp4",
    videoDesktop: "/media/videos/hero-hero.mp4",
    poster: "/media/videos/hero.webp",
    headline: "Imagens aéreas que fazem seu projeto decolar.",
    subheadline:
      "Drones FPV e estabilizados para eventos, casamentos, esportes e marcas. Base em Ariquemes (RO), voando por todo o Brasil.",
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

  services: Object.keys(SERVICE_TITLES).map((id) => ({ id, image: `/media/servicos/${id}.webp` })),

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
  return {
    ...defaultContent,
    ...stored,
    hero: { ...defaultContent.hero, ...stored.hero },
    about: { ...defaultContent.about, ...stored.about },
    // sempre os 8 serviços, na ordem fixa; só a imagem pode vir do conteúdo salvo
    services: defaultContent.services.map((d) => stored.services?.find((s) => s?.id === d.id && s.image) ?? d),
  };
}
