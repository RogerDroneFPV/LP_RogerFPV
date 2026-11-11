"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { site } from "@/lib/site";
import { RevealGroup, RevealText } from "@/components/motion/reveal";

const STATS = [
  {
    value: "FPV",
    unit: "+ estabilizado",
    label: "as duas linguagens de imagem com um só profissional",
  },
  { value: "4K", unit: "", label: "de resolução em toda captação" },
  { value: "RO", unit: "+ BR", label: "base em Rondônia, voo onde precisar" },
];

export function About({ photo }: { photo: string }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.fromTo(
        ".about-photo",
        { clipPath: "inset(18% 12% 18% 12%)" },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          ease: "none",
          scrollTrigger: {
            trigger: ".about-photo",
            start: "top 95%",
            end: "top 35%",
            scrub: true,
          },
        },
      );
      gsap.fromTo(
        ".about-photo img",
        { scale: 1.2 },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: ".about-photo",
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        },
      );
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="sobre"
      className="relative pt-28 pb-24 md:pt-40 md:pb-32 lg:flex lg:min-h-svh lg:items-center lg:pt-28 lg:pb-[clamp(2rem,6vh,5rem)]"
    >
      <div className="container-x grid w-full gap-14 lg:grid-cols-12 lg:gap-12 xl:gap-20">
        <div className="relative lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
          <figure className="about-photo relative aspect-[4/5] overflow-hidden rounded-sm bg-surface lg:aspect-auto lg:h-[min(720px,calc(100svh-10rem))]">
            <Image
              src={photo}
              alt="Roger Santos pilotando com óculos FPV"
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              unoptimized={!photo.startsWith("/media/")}
              className="object-cover object-[50%_25%]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-canvas/70 via-transparent to-transparent" />
            <figcaption className="absolute inset-x-5 bottom-5 flex items-end justify-between text-sm">
              <span className="font-semibold">{site.owner}</span>
              <span className="text-ink-soft">{site.base}</span>
            </figcaption>
          </figure>
        </div>

        <div className="lg:col-span-7">
          <RevealText className="font-display text-[clamp(2.25rem,min(4.6vw,7.8vh),5rem)] leading-[0.92] font-black">
            Eu coloco a câmera onde{" "}
            <span className="text-acid">ninguém mais chega.</span>
          </RevealText>

          <RevealGroup className="mt-10 grid gap-6 text-lg leading-relaxed text-ink-soft lg:mt-[clamp(1.25rem,4vh,2.5rem)] lg:text-[clamp(1rem,2.3vh,1.125rem)] xl:grid-cols-2 xl:gap-10">
            <p data-reveal>
              Sou{" "}
              <strong className="font-semibold text-ink">Roger Santos</strong>,
              piloto de drones FPV e criador da Roger.FPV, com base em
              Ariquemes, Rondônia. Faço captações aéreas para casamentos,
              pré-weddings, rodeios, motocross, kart, eventos esportivos,
              empresas e produções audiovisuais.
            </p>
            <p data-reveal>
              Meu diferencial está na criatividade, precisão e domínio técnico,
              combinando drones FPV e estabilizados para capturar perspectivas
              únicas. Cada projeto tem planejamento, equipamento profissional e
              compromisso com a segurança.
            </p>
          </RevealGroup>

          <RevealGroup className="mt-14 grid grid-cols-1 gap-6 border-t border-line-strong pt-8 sm:grid-cols-3 lg:mt-[clamp(1.5rem,5vh,3.5rem)] lg:pt-[clamp(1rem,3vh,2rem)]">
            {STATS.map((s) => (
              <div data-reveal key={s.label}>
                <p className="text-4xl font-black tracking-tight md:text-5xl lg:text-[clamp(2rem,6vh,3rem)]">
                  {s.value}
                  {s.unit && (
                    <span className="ml-1.5 inline-block text-lg font-semibold whitespace-nowrap text-acid">
                      {s.unit}
                    </span>
                  )}
                </p>
                <p className="mt-2 text-sm text-ink-muted">{s.label}</p>
              </div>
            ))}
          </RevealGroup>
        </div>
      </div>
    </section>
  );
}
