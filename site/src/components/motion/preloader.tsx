"use client";

import { useEffect, useRef, useState } from "react";
import { markReady, preload } from "@/lib/preload";
import { Brand } from "@/components/brand";

/**
 * Tela de carregamento: a marca "ROGER FPV" chega em velocidade (animação em globals.css, classe pl-type)
 * e o contador sobe de 0 a 100%.
 *
 * O número acompanha o carregamento de verdade (fonte, primeiro vídeo do topo e a página),
 * nunca anda mais rápido que MIN_MS (para a animação dar tempo de aparecer) e, se algo travar,
 * completa sozinho em MAX_MS.
 */
const MIN_MS = 2600;
const MIN_MS_REPEAT = 1100; // segunda visita na mesma sessão: arquivos já estão em cache
const MAX_MS = 9000;
const HOLD_MS = 450; // pausa curta em 100% antes do site abrir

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

    // a animação da marca só dispara com a fonte pronta, para não trocar de fonte no meio
    const go = () => logo.current?.classList.add("pl-go");
    const goTimer = setTimeout(go, 700);
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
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
      const sum = (fontsOk ? 0.15 : 0) + videoProgress() * 0.6 + (pageOk ? 0.25 : 0);
      const real = elapsed > MAX_MS ? 1 : sum;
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
      {/* brilho em gradiente, sem filter: blur (no Safari do iPhone o blur por baixo da marca animada pinta uma tarja escura) */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 size-[min(110vw,48rem)] -translate-1/2 bg-[radial-gradient(closest-side,rgb(198_255_31/0.11),transparent)]"
      />

      <div ref={logo} className="relative">
        <Brand className="pl-type text-[clamp(3.5rem,14vw,7rem)]" />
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
