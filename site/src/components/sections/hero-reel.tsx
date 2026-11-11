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
  label: string;
};

const SEGMENT_MS = 7000;

/**
 * Vídeo de fundo do topo alternando entre vários clipes. Usa duas camadas: enquanto uma toca,
 * a outra já carrega o próximo, e a troca é um cross-fade. Pausa quando o topo sai da tela.
 */
export function HeroReel({ clips }: { clips: ReelClip[] }) {
  const layers = [useRef<HTMLVideoElement>(null), useRef<HTMLVideoElement>(null)];
  const [front, setFront] = useState(0);
  const [index, setIndex] = useState(0);
  const state = useRef({ index: 0, front: 0, visible: true, started: false, timer: 0 as unknown as ReturnType<typeof setTimeout> });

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
    a.play().catch(() => {});
    const single = clips.length < 2 || prefersReducedMotion();
    a.loop = single;
    if (single) return;

    const schedule = () => {
      clearTimeout(s.timer);
      s.timer = setTimeout(next, SEGMENT_MS);
    };

    function next() {
      if (!s.visible) return;
      const incoming = vids[1 - s.front];
      const outgoing = vids[s.front];
      incoming.currentTime = 0;
      incoming.play().catch(() => {});
      s.front = 1 - s.front;
      s.index = (s.index + 1) % clips.length;
      setFront(s.front);
      setIndex(s.index);
      // depois do fade, a camada que saiu pausa e já carrega o clipe seguinte
      setTimeout(() => {
        outgoing.pause();
        load(outgoing, s.index + 1);
      }, 1300);
      schedule();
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
      if (s.visible) {
        cur.play().catch(() => {});
        if (s.started) schedule();
      } else {
        cur.pause();
        clearTimeout(s.timer);
      }
    });
    io.observe(a);
    // o 2º clipe só começa a baixar depois do carregamento inicial, para o 1º ter a banda toda
    whenReady(() => {
      s.started = true;
      load(b, 1);
      schedule();
    });

    return () => {
      clearTimeout(s.timer);
      io.disconnect();
      a.removeEventListener("ended", onEnded);
      b.removeEventListener("ended", onEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clips]);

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

      {clips.length > 1 && (
        <div className="absolute inset-x-5 bottom-6 z-10 flex flex-col items-start gap-2.5 md:inset-x-9 lg:inset-x-0 lg:bottom-20 lg:items-center lg:gap-3">
          <p key={index} className="hud animate-in fade-in slide-in-from-bottom-1 text-ink-soft duration-700">
            {clips[index]?.label}
          </p>
          <div className="flex gap-1.5">
            {clips.map((c, i) => (
              <span key={c.src + i} className="h-0.5 w-6 overflow-hidden rounded-full bg-white/20">
                <span
                  className={cn(
                    "block h-full bg-acid",
                    i === index ? "animate-[reel_7s_linear_forwards]" : i < index ? "w-full" : "w-0",
                  )}
                />
              </span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
