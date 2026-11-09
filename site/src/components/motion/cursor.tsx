"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/**
 * Cursor em forma de mira de OSD FPV. Cresce sobre elementos clicáveis e mostra
 * um rótulo quando o alvo tem data-cursor="texto" (ex.: "PLAY" nos vídeos).
 */
export function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const r = ring.current!;
    const d = dot.current!;
    gsap.set([r, d], { xPercent: -50, yPercent: -50, autoAlpha: 0 });

    const rx = gsap.quickTo(r, "x", { duration: 0.45, ease: "power3.out" });
    const ry = gsap.quickTo(r, "y", { duration: 0.45, ease: "power3.out" });
    const dx = gsap.quickTo(d, "x", { duration: 0.08 });
    const dy = gsap.quickTo(d, "y", { duration: 0.08 });

    let state = "";
    const move = (e: PointerEvent) => {
      gsap.to([r, d], { autoAlpha: 1, duration: 0.2, overwrite: "auto" });
      rx(e.clientX);
      ry(e.clientY);
      dx(e.clientX);
      dy(e.clientY);

      const target = (e.target as HTMLElement).closest<HTMLElement>("a, button, [data-cursor], input, textarea, label");
      const text = target?.dataset.cursor ?? "";
      const next = !target ? "" : text ? `label:${text}` : target.matches("input, textarea") ? "text" : "hover";
      if (next === state) return;
      state = next;
      label.current!.textContent = text;
      gsap.to(r, {
        width: next.startsWith("label") ? 88 : next === "hover" ? 56 : next === "text" ? 4 : 34,
        height: next.startsWith("label") ? 88 : next === "hover" ? 56 : next === "text" ? 28 : 34,
        backgroundColor: next.startsWith("label") ? "rgba(198,255,31,1)" : "rgba(198,255,31,0)",
        duration: 0.35,
        ease: "power3.out",
      });
      gsap.to(label.current, { autoAlpha: next.startsWith("label") ? 1 : 0, duration: 0.2 });
      gsap.to(d, { autoAlpha: next ? 0 : 1, duration: 0.2 });
    };
    const leave = () => gsap.to([r, d], { autoAlpha: 0, duration: 0.2 });

    window.addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", leave);
    document.documentElement.classList.add("has-custom-cursor");
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.documentElement.classList.remove("has-custom-cursor");
    };
  });

  return (
    <>
      <div
        ref={ring}
        aria-hidden
        className="hud-corners pointer-events-none fixed top-0 left-0 z-[70] hidden size-[34px] [@media(hover:hover)_and_(pointer:fine)]:flex items-center justify-center rounded-[2px] mix-blend-difference [--s:8px]"
      >
        <span ref={label} className="hud text-[10px] font-bold text-black opacity-0" />
      </div>
      <div
        ref={dot}
        aria-hidden
        className="pointer-events-none fixed top-0 left-0 z-[70] hidden size-1 rounded-full bg-acid [@media(hover:hover)_and_(pointer:fine)]:block"
      />
    </>
  );
}
