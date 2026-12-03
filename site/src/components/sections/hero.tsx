"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownRight, Pause, Play } from "lucide-react";
import { gsap, scrollToTarget, useGSAP } from "@/lib/gsap";
import { whenReady } from "@/lib/preload";
import { whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { SiteContent } from "@/lib/content";
import { Magnetic } from "@/components/motion/magnetic";
import { RevealText } from "@/components/motion/reveal";
import { WhatsAppIcon } from "@/components/icons";
import { HeroReel, type ReelClip } from "./hero-reel";

/** OSD de FPV: os números "vivos" são escritos direto no DOM, sem re-render do React. */
function Osd() {
  const tc = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / 30) return;
      last = now;
      const s = (now - start) / 1000;
      const f = Math.floor((s % 1) * 30);
      const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
      if (tc.current)
        tc.current.textContent = `${pad(s / 3600)}:${pad((s / 60) % 60)}:${pad(s % 60)}:${pad(f)}`;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div aria-hidden className="hud pointer-events-none absolute inset-4 z-10 text-ink-soft/80 md:inset-8">
      <div className="absolute top-20 left-3 flex items-center gap-2 md:top-20 md:left-5">
        <span className="size-2 animate-blink rounded-full bg-rec shadow-[0_0_10px_var(--rec)]" />
        <span className="text-ink">REC</span>
        <span ref={tc} className="tabular-nums">
          00:00:00:00
        </span>
      </div>
    </div>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Topo em tela cheia: vídeos se alternando, título no canto inferior esquerdo e, no direito,
 * o texto do vídeo atual em cima do botão de play/pause.
 * Play: o título sai e fica só o vídeo com o texto dele. Pause: o vídeo para e o título volta.
 */
export function Hero({ hero }: { hero: SiteContent["hero"] }) {
  const root = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [watching, setWatching] = useState(false);
  const [paused, setPaused] = useState(false);
  const showPause = watching && !paused;

  function toggle() {
    if (showPause) {
      setPaused(true);
      setWatching(false);
    } else {
      setPaused(false);
      setWatching(true);
    }
  }

  // título em 2 linhas no desktop ("Imagens aéreas que fazem / seu projeto decolar."), última palavra em verde.
  // Quebras com "\n" no texto têm prioridade; sem elas, quebra depois da 4ª palavra.
  const headLines = hero.headline.includes("\n")
    ? hero.headline.trim().split(/\s*\n\s*/)
    : (() => {
        const w = hero.headline.trim().split(/\s+/);
        return w.length > 4 ? [w.slice(0, 4), w.slice(4)].map((l) => l.join(" ")) : [w.join(" ")];
      })();
  const lastLine = headLines.pop()!.split(" ");
  const headLast = lastLine.pop();

  const clips = useMemo<ReelClip[]>(
    () => hero.clips.map((c) => ({ src: c.src, mobileSrc: c.mobile, poster: c.poster })),
    [hero.clips],
  );
  const label = hero.clips[index]?.label;

  useGSAP(
    () => {
      // entrada do topo: começa quando a tela de carregamento sai
      const intro = gsap.timeline({ paused: true });
      intro.fromTo(".hero-media", { scale: 1.15 }, { scale: 1, duration: 2.4, ease: "power2.out" }, 0);
      intro.from("[data-hero-fade]", { y: 24, opacity: 0, duration: 1.2, ease: "power3.out", stagger: 0.12 }, 0.6);
      whenReady(() => intro.play());
      // vídeo afasta ao rolar
      gsap.to(".hero-media", {
        scale: 1.08,
        yPercent: 12,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
      gsap.to(".hero-content", {
        yPercent: -30,
        opacity: 0,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "20% top", end: "80% top", scrub: true },
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="hero" className="relative h-svh min-h-[600px] overflow-hidden bg-canvas">
      <div className="hero-media absolute inset-0">
        <HeroReel clips={clips} paused={paused} onIndexChange={setIndex} />
        {/* o vídeo fica com a cor original: só um degradê embaixo para o texto ler bem */}
        <div className="absolute inset-x-0 bottom-0 h-[75%] bg-gradient-to-t from-canvas via-canvas/55 to-transparent" />
        {/* faixa sutil no alto para o menu continuar legível sobre céu claro */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-canvas/45 to-transparent" />
      </div>

      <Osd />

      {/* título, texto de apoio e botões: canto inferior esquerdo */}
      <div className="hero-content hero-x absolute inset-x-0 bottom-0 z-20 pb-28 md:pb-16">
        <div
          aria-hidden={watching}
          className={cn(
            "transition-[opacity,transform] duration-700 ease-out",
            watching && "pointer-events-none translate-y-8 opacity-0",
          )}
        >
          <RevealText
            as="h1"
            immediate
            delay={0.6}
            className="font-display text-[clamp(2.4rem,5.2vw,5.75rem)] leading-[1.05] font-extrabold tracking-[-0.01em]"
          >
            {/* no computador são sempre 2 linhas; no celular a linha não cabe, então lá o texto quebra sozinho */}
            {headLines.map((l, i) => (
              <span key={i} className="lg:whitespace-nowrap">
                {l} <br className="hidden lg:block" />
              </span>
            ))}
            <span className="lg:whitespace-nowrap">
              {lastLine.join(" ")} <span className="text-acid">{headLast}</span>
            </span>
          </RevealText>
          <p data-hero-fade className="mt-6 max-w-xl text-base text-ink-soft md:mt-7 md:text-lg">
            {hero.subheadline}
          </p>
          <div data-hero-fade className="mt-8 flex flex-wrap items-center gap-3 md:mt-9">
            <Magnetic>
              <a
                href={whatsappLink()}
                target="_blank"
                rel="noopener"
                tabIndex={watching ? -1 : undefined}
                className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-acid py-4 pr-6 pl-5 font-semibold text-black shadow-[0_0_40px_-8px_var(--acid-glow)]"
              >
                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/50 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                <WhatsAppIcon className="relative size-5" />
                <span className="relative">Pedir orçamento</span>
              </a>
            </Magnetic>
            <button
              type="button"
              onClick={() => scrollToTarget("#portfolio")}
              tabIndex={watching ? -1 : undefined}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/35 px-5 py-4 text-sm text-ink backdrop-blur-md transition-colors hover:border-acid hover:text-acid"
            >
              Ver portfólio <ArrowDownRight className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* texto do vídeo atual em cima do botão de play/pause: canto inferior direito */}
      <div className="hero-content hero-x pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-end pb-7 md:pb-16">
        <div data-hero-fade className="pointer-events-auto flex flex-col items-end gap-5">
          {label && (
            <div
              key={index}
              aria-live="polite"
              className={cn(
                "max-w-[78vw] flex-col items-end text-right animate-[hero-label_0.7s_ease-out] md:max-w-[38vw]",
                // no celular só aparece no modo vídeo, para não brigar com o título
                watching ? "flex" : "hidden md:flex",
              )}
            >
              <span className="text-xs font-semibold tracking-[0.25em] text-acid tabular-nums">
                {pad(index + 1)} / {pad(hero.clips.length)}
              </span>
              <span
                className={cn(
                  "mt-1 font-display leading-[0.95] font-extrabold tracking-[-0.01em] text-balance uppercase transition-[font-size] duration-700 ease-out",
                  watching ? "text-[clamp(2rem,5vw,4.5rem)]" : "text-[clamp(1.15rem,1.8vw,1.6rem)]",
                )}
              >
                {label}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={toggle}
            aria-label={showPause ? "Pausar o vídeo" : "Assistir ao vídeo"}
            className="flex size-12 items-center justify-center rounded-full border border-white/40 bg-black/25 text-ink backdrop-blur-md transition-colors hover:border-acid hover:text-acid md:size-14"
          >
            {showPause ? (
              <Pause className="size-5" fill="currentColor" strokeWidth={0} />
            ) : (
              <Play className="size-5 translate-x-px" fill="currentColor" strokeWidth={0} />
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
