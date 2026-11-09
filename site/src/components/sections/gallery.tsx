"use client";

import { useRef } from "react";
import type { Photo } from "@/lib/content";
import { gsap, prefersReducedMotion, ScrollTrigger, useGSAP } from "@/lib/gsap";

export function Gallery({ photos }: { photos: Photo[] }) {
  const root = useRef<HTMLElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const t = track.current!;
      // alinha a primeira foto com o texto do título (margem + padding do container-x)
      const align = () => {
        const h = head.current!;
        const left = h.getBoundingClientRect().left + parseFloat(getComputedStyle(h).paddingLeft);
        t.style.setProperty("--gx", `${left}px`);
      };
      align();
      if (prefersReducedMotion()) return;
      ScrollTrigger.addEventListener("refreshInit", align);
      const distance = () => t.scrollWidth - window.innerWidth;

      const tween = gsap.to(t, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onUpdate: (st) => gsap.set(bar.current, { scaleX: st.progress }),
        },
      });

      // parallax da foto dentro do card, amarrado ao movimento horizontal
      gsap.utils.toArray<HTMLElement>(".gallery-img").forEach((img) => {
        gsap.fromTo(
          img,
          { xPercent: -12 },
          {
            xPercent: 12,
            ease: "none",
            scrollTrigger: {
              trigger: img.parentElement,
              containerAnimation: tween,
              start: "left right",
              end: "right left",
              scrub: true,
            },
          },
        );
      });
      return () => ScrollTrigger.removeEventListener("refreshInit", align);
    },
    { scope: root, dependencies: [photos.length] },
  );

  return (
    <section ref={root} id="galeria" className="relative overflow-hidden bg-surface">
      <div className="flex h-svh flex-col justify-center py-20 motion-reduce:h-auto">
        <div ref={head} className="container-x mb-10">
          <h2 className="font-display text-[clamp(2.25rem,5vw,5rem)] leading-[0.92] font-black">
            Bastidores <span className="text-outline">&amp; frota</span>
          </h2>
        </div>

        {/* o padding esquerdo (--gx) alinha a primeira foto com o título; calculado no useGSAP */}
        <div
          ref={track}
          className="flex w-max gap-4 pr-5 pl-[var(--gx,1.25rem)] will-change-transform md:gap-5 motion-reduce:w-full motion-reduce:overflow-x-auto"
        >
          {photos.map((p, i) => (
            <figure
              key={p.id}
              className="group relative h-[52svh] shrink-0 overflow-hidden rounded-sm bg-surface-2 md:h-[62svh]"
              style={{ aspectRatio: i % 3 === 1 ? "4 / 5" : "3 / 4" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.src}
                alt={p.alt}
                loading="lazy"
                className="gallery-img absolute inset-y-0 -left-[15%] h-full w-[130%] max-w-none object-cover transition-[filter] duration-700 group-hover:brightness-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              <figcaption className="absolute inset-x-4 bottom-4 translate-y-2 text-sm text-ink-soft opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                {p.alt}
              </figcaption>
            </figure>
          ))}
          <div className="flex h-[52svh] w-[40vw] shrink-0 items-center justify-center md:h-[62svh] md:w-[24vw]">
            <p className="text-center text-2xl font-bold tracking-tight text-ink-faint">
              Mais no
              <br />
              <a href="https://www.instagram.com/roger.fpv/" target="_blank" rel="noopener" className="text-acid hover:underline">
                @roger.fpv
              </a>
            </p>
          </div>
        </div>

        <div className="container-x mt-10">
          <div className="h-px w-full bg-line-strong">
            <div ref={bar} className="h-px w-full origin-left scale-x-0 bg-acid" />
          </div>
        </div>
      </div>
    </section>
  );
}
