"use client";

import { useEffect, useMemo, useRef } from "react";
import { ArrowDownRight } from "lucide-react";
import { gsap, scrollToTarget, useGSAP } from "@/lib/gsap";
import { whenReady } from "@/lib/preload";
import { whatsappLink } from "@/lib/site";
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
    <div
      aria-hidden
      className="hud pointer-events-none absolute inset-4 z-10 text-ink-soft/80 md:inset-8"
    >
      <div className="hud-corners absolute inset-0 opacity-60 [--s:22px]" />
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

export function Hero({
  hero,
  portfolio,
}: {
  hero: SiteContent["hero"];
  portfolio: SiteContent["portfolio"];
}) {
  const root = useRef<HTMLElement>(null);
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

  // o topo alterna entre o vídeo principal e os vídeos do portfólio
  const clips = useMemo<ReelClip[]>(
    () => [
      {
        // no topo só aparecem 7 segundos de cada vídeo: usa o trecho leve em vez do arquivo completo
        src: hero.videoDesktop ?? hero.video,
        mobileSrc: hero.videoMobile,
        poster: hero.poster,
        label: "Destaque",
      },
      // eventos vão para o fim, para o topo não parecer só de shows logo de cara
      ...[...portfolio.filter((p) => p.src !== hero.video)]
        .sort(
          (x, y) =>
            Number(/evento|show/i.test(x.category)) -
            Number(/evento|show/i.test(y.category)),
        )
        .map((p) => ({
          src: p.hero ?? p.src,
          mobileSrc: p.mobile,
          poster: p.poster,
          label: `${p.category} · ${p.title}`,
        })),
    ],
    [hero.video, hero.videoDesktop, hero.videoMobile, hero.poster, portfolio],
  );

  useGSAP(
    () => {
      // entrada do topo: começa quando a tela de carregamento sai
      const intro = gsap.timeline({ paused: true });
      intro.fromTo(".hero-media", { scale: 1.15 }, { scale: 1, duration: 2.4, ease: "power2.out" }, 0);
      intro.from("[data-hero-fade]", { y: 24, opacity: 0, duration: 1.2, ease: "power3.out", stagger: 0.12 }, 0.6);
      whenReady(() => intro.play());
      // vídeo afasta e escurece ao rolar
      gsap.to(".hero-media", {
        scale: 1.08,
        yPercent: 12,
        ease: "none",
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
      gsap.to(".hero-content", {
        yPercent: -30,
        opacity: 0,
        ease: "none",
        scrollTrigger: {
          trigger: root.current,
          start: "20% top",
          end: "80% top",
          scrub: true,
        },
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="hero"
      className="relative h-svh min-h-[640px] overflow-hidden bg-canvas"
    >
      <div className="hero-media absolute inset-0">
        <HeroReel clips={clips} />
        <div className="absolute inset-0 bg-canvas/30" />
        <div className="scanlines absolute inset-0 opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/30 to-canvas/60" />
        {/* escurece mais do lado do texto */}
        <div className="absolute inset-0 bg-gradient-to-r from-canvas/85 via-canvas/40 to-transparent" />
      </div>

      <Osd />

      <div className="hero-content container-x relative z-20 grid h-full grid-rows-[1fr_auto] gap-2 pt-24 pb-20 lg:grid-rows-1 lg:place-items-center lg:pt-16 lg:pb-0">
        {/* no celular empurra o texto para baixo; no desktop o texto fica no centro da tela */}
        <div aria-hidden className="lg:hidden" />
        <div className="flex flex-col items-center text-center">
          <RevealText
            as="h1"
            immediate
            delay={0.6}
            className="font-display text-[clamp(2.5rem,5.8vw,6.25rem)] leading-[1.08] font-extrabold tracking-[-0.01em]"
          >
            {/* no celular a linha não cabe, então lá o texto quebra sozinho */}
            {headLines.map((l, i) => (
              <span key={i}>
                {l} <br className="hidden lg:block" />
              </span>
            ))}
            {lastLine.join(" ")} <span className="text-acid">{headLast}</span>
          </RevealText>
          <div className="mt-[1.75rem] flex flex-col items-center gap-[2.25rem] md:mt-[2.5rem]">
            <p
              data-hero-fade
              className="max-w-xl text-base text-ink-soft md:text-lg"
            >
              {hero.subheadline}
            </p>
            <div data-hero-fade className="flex flex-wrap items-center justify-center gap-3">
              <Magnetic>
                <a
                  href={whatsappLink()}
                  target="_blank"
                  rel="noopener"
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
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/35 px-5 py-4 text-sm text-ink backdrop-blur-md transition-colors hover:border-acid hover:text-acid"
              >
                Ver portfólio <ArrowDownRight className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
