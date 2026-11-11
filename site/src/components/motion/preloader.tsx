"use client";

import { useEffect, useRef, useState } from "react";
import { markReady, preload } from "@/lib/preload";

/**
 * Tela de carregamento: a tipografia da logo chega em velocidade, o rastro passa por baixo dela
 * (animações em globals.css, classes pl-*) e o contador sobe de 0 a 100%.
 * O drone 3D (DroneFlight) desenha por cima desta tela e voa conforme `preload.progress`.
 *
 * O número acompanha o carregamento de verdade (fonte, primeiro vídeo do topo, drone 3D e a página),
 * nunca anda mais rápido que MIN_MS (para a animação dar tempo de aparecer) e, se algo travar,
 * completa sozinho em MAX_MS.
 */
const MIN_MS = 3400;
const MIN_MS_REPEAT = 1100; // segunda visita na mesma sessão: arquivos já estão em cache
const MAX_MS = 9000;
const HOLD_MS = 1250; // em 100% o drone atravessa a tela (FLY_MS no drone-flight) e só então o site abre

export function Preloader() {
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const logo = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    const html = document.documentElement;
    html.style.overflow = "hidden";

    let repeat = false;
    try {
      repeat = sessionStorage.getItem("rfpv-loaded") === "1";
    } catch {}
    const minMs = repeat ? MIN_MS_REPEAT : MIN_MS;

    let fontsOk = false;
    let pageOk = document.readyState === "complete";
    document.fonts?.ready.then(() => (fontsOk = true));
    const onLoad = () => (pageOk = true);
    window.addEventListener("load", onLoad);

    // o vídeo do topo é procurado uma vez só (e de novo apenas enquanto ainda não existe)
    let heroVideo: HTMLVideoElement | null = null;
    const videoProgress = () => {
      const v = (heroVideo ??= document.querySelector<HTMLVideoElement>("#hero video[src]"));
      if (!v) return 0;
      if (v.readyState >= 3) return 1;
      return v.readyState >= 2 ? 0.6 : v.readyState >= 1 ? 0.25 : 0;
    };

    // a animação da logo só dispara com as duas imagens prontas, para não começar pela metade
    const imgs = Array.from(logo.current?.querySelectorAll("img") ?? []);
    const go = () => logo.current?.classList.add("pl-go");
    const goTimer = setTimeout(go, 700);
    Promise.all(imgs.map((i) => i.decode().catch(() => {}))).then(() => {
      clearTimeout(goTimer);
      go();
    });

    const start = performance.now();
    let shown = 0;
    let raf = 0;
    let finishing = false;
    let lastPct = -1;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const elapsed = performance.now() - start;
      const sum = (fontsOk ? 0.1 : 0) + videoProgress() * 0.45 + (preload.droneReady ? 0.3 : 0) + (pageOk ? 0.15 : 0);
      // até o drone carregar o número para em 30%, para ele aparecer logo no começo do voo
      const real = elapsed > MAX_MS ? 1 : preload.droneReady ? sum : Math.min(sum, 0.3);
      const cap = Math.min(1, elapsed / minMs);
      // só sobe: o vídeo pode oscilar entre "pronto" e "carregando" e o número não pode voltar
      shown = Math.max(shown, shown + (Math.min(real, cap) - shown) * 0.1);
      if (Math.min(real, cap) >= 1 && shown > 0.975) shown = 1;

      preload.progress = shown;
      // só mexe na página quando o número muda de verdade
      const pct = Math.round(shown * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        if (counter.current) counter.current.textContent = String(pct);
      }
      if (bar.current) bar.current.style.transform = `scaleX(${shown})`;

      if (shown === 1 && !finishing) {
        finishing = true;
        preload.fullAt = performance.now();
        setTimeout(() => {
          markReady();
          try {
            sessionStorage.setItem("rfpv-loaded", "1");
          } catch {}
          root.current?.classList.add("opacity-0");
          html.style.overflow = "";
          setTimeout(() => setGone(true), 900);
        }, HOLD_MS);
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(goTimer);
      window.removeEventListener("load", onLoad);
      html.style.overflow = "";
    };
  }, []);

  if (gone) return null;

  return (
    <div
      ref={root}
      id="preloader"
      role="status"
      aria-live="polite"
      aria-label="Carregando o site"
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-canvas transition-opacity duration-700 ease-out"
    >
      <noscript>
        <style>{"#preloader{display:none}"}</style>
      </noscript>
      <div aria-hidden className="hud-corners pointer-events-none absolute inset-4 opacity-50 [--s:22px] md:inset-8" />
      <div aria-hidden className="absolute top-1/2 left-1/2 size-[min(80vw,36rem)] -translate-1/2 rounded-full bg-acid/10 blur-3xl" />

      {/* logo em duas camadas do mesmo tamanho: o rastro por baixo e a tipografia por cima */}
      <div ref={logo} className="relative w-[min(78vw,26rem)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-trail.webp" alt="" width={883} height={277} className="pl-trail absolute inset-0 h-full w-full" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-type.webp" alt="Roger FPV" width={883} height={277} fetchPriority="high" className="pl-type relative w-full" />
      </div>

      {/* contador */}
      <div className="absolute inset-x-4 bottom-8 flex items-end justify-between gap-6 md:inset-x-8 md:bottom-12">
        <span className="hud text-ink-muted">Preparando o voo</span>
        <p className="font-display text-[clamp(3rem,9vw,7.5rem)] leading-[0.8] font-black tabular-nums">
          <span ref={counter}>0</span>
          <span className="text-acid">%</span>
        </p>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/10">
        <div ref={bar} className="h-full origin-left scale-x-0 bg-acid shadow-[0_0_12px_var(--acid)]" />
      </div>
    </div>
  );
}
