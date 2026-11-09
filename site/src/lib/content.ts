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
  // fotos profissionais primeiro; as antigas que mostram cenas diferentes ficam no fim
  gallery: [
    {
      id: "f1",
      src: "/media/fotos/roger-retrato.webp",
      alt: "Roger Santos sorrindo com a mochila de equipamentos",
      wide: true,
    },
    {
      id: "f2",
      src: "/media/fotos/roger-cinelog-mao.webp",
      alt: "Roger segurando o Cinelog 2.5 e o rádio",
    },
    {
      id: "f3",
      src: "/media/fotos/volador-35.webp",
      alt: "Drone FPV Volador 3.5",
      wide: true,
    },
    {
      id: "f4",
      src: "/media/fotos/roger-pilotando-lago.webp",
      alt: "Roger pilotando com óculos FPV e o drone em voo ao fundo",
      wide: true,
    },
    {
      id: "f5",
      src: "/media/fotos/radiomaster-detalhe.webp",
      alt: "Detalhe do rádio Radiomaster",
    },
    {
      id: "f6",
      src: "/media/fotos/roger-ponte.webp",
      alt: "Roger pilotando sobre a ponte",
      wide: true,
    },
    {
      id: "f7",
      src: "/media/fotos/cinelog-25.webp",
      alt: "Cinewhoop Cinelog 2.5",
      wide: true,
    },
    {
      id: "f8",
      src: "/media/fotos/roger-mochila.webp",
      alt: "Roger de costas com a mochila de drones",
    },
    {
      id: "f9",
      src: "/media/fotos/roger-pilotando-arvore.webp",
      alt: "Roger pilotando com óculos FPV no parque",
    },
    {
      id: "f10",
      src: "/media/fotos/oculos-dji-goggles-2.webp",
      alt: "Óculos DJI Goggles 2",
      wide: true,
    },
    {
      id: "f11",
      src: "/media/fotos/roger-cinewhoop-voo.webp",
      alt: "Roger pilotando um cinewhoop em voo baixo",
      wide: true,
    },
    {
      id: "f12",
      src: "/media/fotos/velociraptor-30.webp",
      alt: "Drone FPV Velociraptor 3.0 com câmera de ação",
      wide: true,
    },
    {
      id: "f13",
      src: "/media/fotos/radio-maos.webp",
      alt: "Mãos no rádio durante o voo",
    },
    {
      id: "f14",
      src: "/media/fotos/oculos-adesivo.webp",
      alt: "Óculos FPV com o adesivo Roger FPV",
    },
    {
      id: "f15",
      src: "/media/fotos/roger-deck.webp",
      alt: "Roger com o drone e o rádio no deck",
    },
    {
      id: "f16",
      src: "/media/fotos/flylens-85.webp",
      alt: "Micro drone FlyLens 85",
      wide: true,
    },
    {
      id: "f17",
      src: "/media/fotos/radiomaster-gx12.webp",
      alt: "Rádio Radiomaster GX12",
      wide: true,
    },
    {
      id: "f18",
      src: "/media/fotos/radio-ponte.webp",
      alt: "Rádio em mãos sobre a ponte",
    },
    {
      id: "g1",
      src: "/media/fotos/roger-cachoeira.webp",
      alt: "Roger pilotando em frente a uma cachoeira",
    },
    {
      id: "g6",
      src: "/media/fotos/workshop.webp",
      alt: "Cinewhoop em voo indoor durante evento",
    },
    {
      id: "g4",
      src: "/media/fotos/drone-ceu.webp",
      alt: "Drone FPV em voo contra o céu",
    },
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
  return {
    ...defaultContent,
    ...stored,
    hero: { ...defaultContent.hero, ...stored.hero },
    about: { ...defaultContent.about, ...stored.about },
  };
}
