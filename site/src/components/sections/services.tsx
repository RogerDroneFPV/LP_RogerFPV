"use client";

import { useMemo } from "react";
import { SERVICE_TITLES, type ServiceImage } from "@/lib/content";
import { StickyScroll, type StickyItem } from "@/components/ui/sticky-scroll-reveal";

// Fotos: frames das filmagens do Roger; Esportes e Propaganda são do Unsplash (licença livre) até ele ter material próprio.
const SERVICES: (Omit<StickyItem, "title"> & { id: string })[] = [
  {
    id: "eventos",
    description: "Shows, rodeios e festivais com takes que colocam o público dentro do palco.",
    image: "/media/servicos/eventos.webp",
    imageAlt: "Palco de show iluminado visto pelo drone",
  },
  {
    id: "casamentos",
    description: "Da cerimônia à festa, voos suaves e cinematográficos, e pré-weddings que viram filme.",
    image: "/media/servicos/casamentos.webp",
    imageAlt: "Casal de noivos sobre as pedras de um rio",
  },
  {
    id: "esportes",
    description: "Motocross, kart e corridas: perseguições FPV de até 150 km/h, colado na ação.",
    image: "/media/servicos/esportes.webp",
    imageAlt: "Piloto de motocross saltando contra o céu",
  },
  {
    id: "propaganda",
    description: "Takes de impacto para campanhas, comerciais e conteúdo de marca nas redes.",
    image: "/media/servicos/propaganda.webp",
    imageAlt: "Caminhonete em estrada de terra vista de cima",
  },
  {
    id: "institucional",
    description: "Estrutura, equipe e operação da sua empresa de um ângulo que ninguém esquece.",
    image: "/media/servicos/institucional.webp",
    imageAlt: "Espaço de eventos visto do alto",
  },
  {
    id: "imoveis",
    description: "Tours aéreos e voos por dentro do imóvel que vendem antes da visita.",
    image: "/media/servicos/imoveis.webp",
    imageAlt: "Propriedade à beira de um lago",
  },
  {
    id: "agro",
    description: "Lavouras, rebanhos e propriedades rurais mostrados em toda a sua escala.",
    image: "/media/servicos/agro.webp",
    imageAlt: "Paisagem rural de Rondônia vista do drone",
  },
  {
    id: "obras",
    description: "Acompanhamento de obra e inspeção visual de estruturas com segurança.",
    image: "/media/servicos/obras.webp",
    imageAlt: "Estrutura em obra vista de cima",
  },
];

export function Services({ images }: { images: ServiceImage[] }) {
  // textos fixos; a foto de cada serviço pode ter sido trocada pelo painel
  const items = useMemo<StickyItem[]>(() => {
    const byId = new Map(images.map((s) => [s.id, s.image]));
    return SERVICES.map(({ id, ...s }) => ({ ...s, title: SERVICE_TITLES[id], image: byId.get(id) ?? s.image }));
  }, [images]);

  return (
    <section id="servicos" className="relative">
      <StickyScroll
        items={items}
        stepVh={55}
        heading={
          <h2 className="font-display text-[clamp(1.9rem,min(3.6vw,6vh),4rem)] leading-[0.92] font-black">
            Um drone certo para cada <span className="text-acid">tipo de cena.</span>
          </h2>
        }
      />
    </section>
  );
}
