import { cn } from "@/lib/utils";

/** Marca em texto: "ROGER" grande e "FPV" menor em verde (substitui a logo em imagem). */
export function Brand({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-baseline gap-[0.18em] leading-none font-black tracking-[-0.04em] whitespace-nowrap uppercase",
        className,
      )}
    >
      <span className="text-ink">Roger</span>
      <span className="text-[0.55em] tracking-[0.02em] text-acid">FPV</span>
    </span>
  );
}
