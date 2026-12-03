"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/gsap";
import { whenReady } from "@/lib/preload";
import { cn } from "@/lib/utils";

export type ReelClip = {
  src: string;
  /** versão leve para celular (opcional) */
  mobileSrc?: string;
  poster?: string;
};

export const SEGMENT_MS = 7000;

/**
 * Vídeo de fundo do topo alternando entre vários clipes. Usa duas camadas: enquanto uma toca,
 * a outra já carrega o próximo, e a troca é um cross-fade. Pausa quando o topo sai da tela
 * ou quando o visitante aperta pause (`paused`), e continua de onde parou.
 */
export function HeroReel({
  clips,
  paused = false,
  onIndexChange,
}: {
  clips: ReelClip[];
  paused?: boolean;
  onIndexChange?: (index: number) => void;
}) {
  const layers = [useRef<HTMLVideoElement>(null), useRef<HTMLVideoElement>(null)];
  const [front, setFront] = useState(0);
  const [index, setIndex] = useState(0);
  const state = useRef({
    index: 0,
    front: 0,
    visible: true,
    started: false,
    paused: false,
    multi: false,
    segStart: 0,
    remaining: SEGMENT_MS,
    timer: 0 as unknown as ReturnType<typeof setTimeout>,
    schedule: (() => {}) as (ms: number) => void,
  });
  const onIndex = useRef(onIndexChange);
  useEffect(() => {
    onIndex.current = onIndexChange;
  });

  useEffect(() => {
    if (!clips.length) return;
    const mobile = window.innerWidth < 768;
    const srcOf = (i: number) => {
      const c = clips[i % clips.length];
      return mobile && c.mobileSrc ? c.mobileSrc : c.src;
    };
    const s = state.current;
    const [a, b] = [layers[0].current!, layers[1].current!];
    const vids = [a, b];

    const load = (v: HTMLVideoElement, i: number) => {
      const src = srcOf(i);
      if (v.getAttribute("src") !== src) {
        v.preload = "auto";
        v.setAttribute("src", src);
        // no celular a capa grande não compensa: o vídeo leve já mostra o primeiro quadro
        v.poster = mobile && i > 0 ? "" : (clips[i % clips.length].poster ?? "");
      }
    };

    load(a, 0);
    if (!s.paused) a.play().catch(() => {});
    const single = clips.length < 2 || prefersReducedMotion();
    a.loop = single;
    s.multi = !single;
    if (single) return;

    s.schedule = (ms: number) => {
      clearTimeout(s.timer);
      s.segStart = performance.now();
      s.remaining = ms;
      s.timer = setTimeout(next, ms);
    };

    function next() {
      if (!s.visible || s.paused) return;
      const incoming = vids[1 - s.front];
      const outgoing = vids[s.front];
      incoming.currentTime = 0;
      incoming.play().catch(() => {});
      s.front = 1 - s.front;
      s.index = (s.index + 1) % clips.length;
      setFront(s.front);
      setIndex(s.index);
      onIndex.current?.(s.index);
      // depois do fade, a camada que saiu pausa e já carrega o clipe seguinte
      setTimeout(() => {
        outgoing.pause();
        load(outgoing, s.index + 1);
      }, 1300);
      s.schedule(SEGMENT_MS);
    }

    // clipe curto que acaba antes dos 7s: troca na hora
    const onEnded = (e: Event) => {
      if (e.target === vids[s.front]) next();
    };
    a.addEventListener("ended", onEnded);
    b.addEventListener("ended", onEnded);

    const io = new IntersectionObserver(([entry]) => {
      s.visible = entry.isIntersecting;
      const cur = vids[s.front];
      if (s.visible && !s.paused) {
        cur.play().catch(() => {});
        if (s.started) s.schedule(SEGMENT_MS);
      } else if (!s.visible) {
        cur.pause();
        clearTimeout(s.timer);
      }
    });
    io.observe(a);
    // o 2º clipe só começa a baixar depois do carregamento inicial, para o 1º ter a banda toda
    whenReady(() => {
      s.started = true;
      load(b, 1);
      if (!s.paused) s.schedule(SEGMENT_MS);
    });

    return () => {
      clearTimeout(s.timer);
      io.disconnect();
      a.removeEventListener("ended", onEnded);
      b.removeEventListener("ended", onEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clips]);

  // pause / play do visitante: congela o vídeo e o tempo do clipe, e retoma de onde parou
  useEffect(() => {
    const s = state.current;
    if (s.paused === paused) return;
    s.paused = paused;
    const cur = layers[s.front].current;
    if (paused) {
      cur?.pause();
      clearTimeout(s.timer);
      s.remaining = Math.max(500, s.remaining - (performance.now() - s.segStart));
    } else {
      cur?.play().catch(() => {});
      if (s.multi && s.started && s.visible) s.schedule(s.remaining);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused]);

  return (
    <>
      {[0, 1].map((i) => (
        <video
          key={i}
          ref={layers[i]}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-[1200ms] ease-out",
            front === i ? "opacity-100" : "opacity-0",
          )}
          poster={i === 0 ? clips[0]?.poster : undefined}
          muted
          playsInline
          preload={i === 0 ? "auto" : "none"}
        />
      ))}

      {/* tempo do clipe atual: linha fina no rodapé do topo */}
      {clips.length > 1 && (
        <div aria-hidden className="absolute inset-x-0 bottom-0 z-30 h-[3px] bg-white/10">
          <span
            key={index}
            className="block h-full bg-acid animate-[reel_7s_linear_forwards]"
            style={{ animationPlayState: paused ? "paused" : "running" }}
          />
        </div>
      )}
    </>
  );
}
