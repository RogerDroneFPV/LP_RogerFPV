"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Photo } from "@/lib/content";
import { cn } from "@/lib/utils";

/**
 * Faixa de fotos que a pessoa rola por conta própria (arrastando, deslizando no celular/trackpad ou pelas setas).
 * A página continua descendo normalmente: a faixa não prende o scroll vertical.
 */
export function Gallery({ photos }: { photos: Photo[] }) {
  const head = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const t = track.current!;
    // alinha a primeira foto com o texto do título (margem + padding do container-x)
    const align = () => {
      const h = head.current!;
      const left = h.getBoundingClientRect().left + parseFloat(getComputedStyle(h).paddingLeft);
      t.style.setProperty("--gx", `${left}px`);
    };
    const onScroll = () =>
      setEdges({ start: t.scrollLeft < 8, end: t.scrollLeft + t.clientWidth >= t.scrollWidth - 8 });
    align();
    onScroll();
    window.addEventListener("resize", align);
    t.addEventListener("scroll", onScroll, { passive: true });

    // arrastar com o mouse (no toque o navegador já rola sozinho)
    let down = false;
    let moved = false;
    let startX = 0;
    let startLeft = 0;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      down = true;
      moved = false;
      startX = e.clientX;
      startLeft = t.scrollLeft;
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 4) {
        moved = true;
        t.classList.add("cursor-grabbing", "snap-none");
      }
      if (moved) t.scrollLeft = startLeft - dx;
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      t.classList.remove("cursor-grabbing", "snap-none");
    };
    // depois de arrastar, o clique não deve abrir links
    const onClick = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    };
    t.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    t.addEventListener("click", onClick, true);

    return () => {
      window.removeEventListener("resize", align);
      t.removeEventListener("scroll", onScroll);
      t.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      t.removeEventListener("click", onClick, true);
    };
  }, [photos.length]);

  const step = (dir: 1 | -1) => {
    const t = track.current!;
    t.scrollBy({ left: dir * t.clientWidth * 0.7, behavior: "smooth" });
  };

  const arrow =
    "flex size-12 items-center justify-center rounded-full border border-line-strong text-ink transition-colors hover:border-acid hover:text-acid disabled:pointer-events-none disabled:opacity-30";

  return (
    <section id="galeria" className="relative overflow-hidden bg-surface py-24 md:py-32">
      <div ref={head} className="container-x mb-10 flex items-end justify-between gap-6">
        <h2 className="font-display text-[clamp(2.25rem,5vw,5rem)] leading-[0.92] font-black">
          Bastidores <span className="text-outline">&amp; frota</span>
        </h2>
        <div className="hidden gap-2 md:flex">
          <button type="button" aria-label="Fotos anteriores" onClick={() => step(-1)} disabled={edges.start} className={arrow}>
            <ArrowLeft className="size-5" />
          </button>
          <button type="button" aria-label="Próximas fotos" onClick={() => step(1)} disabled={edges.end} className={arrow}>
            <ArrowRight className="size-5" />
          </button>
        </div>
      </div>

      {/* o padding esquerdo (--gx) alinha a primeira foto com o título */}
      <div
        ref={track}
        className="flex snap-x snap-mandatory scroll-pl-[var(--gx,1.25rem)] gap-4 overflow-x-auto overscroll-x-contain pr-5 pl-[var(--gx,1.25rem)] [scrollbar-width:none] select-none md:cursor-grab md:gap-5 [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((p) => (
          <figure
            key={p.id}
            className="group relative h-[52svh] max-h-[640px] max-w-[80vw] shrink-0 snap-start overflow-hidden rounded-sm bg-surface-2 md:h-[62svh]"
            style={{ aspectRatio: p.wide ? "3 / 2" : "3 / 4" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.src}
              alt={p.alt}
              loading="lazy"
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover transition-[filter,transform] duration-700 group-hover:scale-[1.03] group-hover:brightness-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          </figure>
        ))}
        <div className="flex h-[52svh] max-h-[640px] w-[40vw] shrink-0 snap-start items-center justify-center md:h-[62svh] md:w-[24vw]">
          <p className="text-center text-2xl font-bold tracking-tight text-ink-faint">
            Mais no
            <br />
            <a href="https://www.instagram.com/roger.fpv/" target="_blank" rel="noopener" className="text-acid hover:underline">
              @roger.fpv
            </a>
          </p>
        </div>
      </div>

      {/* dica de que dá para arrastar, só no celular (no desktop ficam as setas) */}
      <p className={cn("hud container-x mt-6 text-ink-muted transition-opacity md:hidden", !edges.start && "opacity-0")}>
        Deslize para o lado →
      </p>
    </section>
  );
}
