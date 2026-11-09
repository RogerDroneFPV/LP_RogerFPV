"use client";

import { useRef, type ElementType, type ReactNode } from "react";
import { gsap, prefersReducedMotion, SplitText, useGSAP } from "@/lib/gsap";
import { whenReady } from "@/lib/preload";
import { cn } from "@/lib/utils";

/** Título que sobe linha a linha, mascarado, quando entra na tela. */
export function RevealText({
  as: Tag = "h2",
  children,
  className,
  delay = 0,
  immediate = false,
}: {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  delay?: number;
  /** anima assim que o site termina de carregar, sem esperar o scroll (usado no topo) */
  immediate?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (!ref.current || prefersReducedMotion()) return;
      // a máscara de cada linha ganha folga em cima/embaixo (ver .split-line-mask) para não cortar acentos
      const split = SplitText.create(ref.current, { type: "lines,words", mask: "lines", linesClass: "split-line" });
      const tween = gsap.from(split.words, {
        yPercent: 110,
        rotate: 4,
        duration: 1.1,
        ease: "expo.out",
        stagger: 0.035,
        delay,
        paused: immediate,
        scrollTrigger: immediate ? undefined : { trigger: ref.current, start: "top 85%", once: true },
      });
      // no topo, espera a tela de carregamento sair
      if (immediate) whenReady(() => tween.play());
      return () => split.revert();
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} className={cn(className)}>
      {children}
    </Tag>
  );
}

/** Fade + subida para blocos comuns. Anima os filhos com [data-reveal] em sequência. */
export function RevealGroup({ children, className, stagger = 0.08 }: { children: ReactNode; className?: string; stagger?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!ref.current || prefersReducedMotion()) return;
      const items = ref.current.querySelectorAll("[data-reveal]");
      gsap.from(items.length ? items : ref.current, {
        y: 40,
        opacity: 0,
        duration: 1,
        ease: "power3.out",
        stagger,
        scrollTrigger: { trigger: ref.current, start: "top 82%", once: true },
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
