"use client";

/**
 * Baseado no "Sticky Scroll Reveal" (Aceternity UI / 21st.dev, MIT), adaptado:
 * - segue o scroll da página (o original rolava dentro de uma caixa de altura fixa);
 * - cada item tem uma imagem que entra com cortina (clip-path) em vez dos gradientes;
 * - lista à esquerda acende o item ativo e expande a descrição; clicar num item rola até ele.
 */
import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { getLenis } from "@/lib/gsap";
import { cn } from "@/lib/utils";

export type StickyItem = {
  title: string;
  description: string;
  image: string;
  imageAlt: string;
};

export function StickyScroll({
  items,
  heading,
  className,
  /** quanto de scroll (em vh) cada item ocupa */
  stepVh = 70,
}: {
  items: StickyItem[];
  heading?: ReactNode;
  className?: string;
  stepVh?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    setActive(
      Math.min(items.length - 1, Math.max(0, Math.floor(p * items.length))),
    );
  });

  const current = items[active];

  // rola até o meio do trecho de scroll que pertence ao item i
  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const range = el.offsetHeight - window.innerHeight;
    const y = top + (range * (i + 0.5)) / items.length;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  return (
    <div
      ref={ref}
      className={cn("relative", className)}
      style={{ height: `${items.length * stepVh + 100}svh` }}
    >
      <div className="sticky top-0 flex h-svh items-center overflow-hidden">
        <div className="container-x grid h-full w-full grid-rows-[auto_1fr] gap-6 pt-24 pb-6 lg:grid-cols-12 lg:grid-rows-1 lg:gap-12 lg:pt-28 lg:pb-10">
          {/* lista */}
          <div className="flex min-h-0 flex-col lg:col-span-5">
            {heading}
            <ol className="mt-[clamp(0.75rem,2.5vh,1.5rem)] hidden min-h-0 flex-1 flex-col justify-center lg:flex">
              {items.map((item, i) => {
                const on = i === active;
                return (
                  <li
                    key={item.title}
                    className="border-b border-line first:border-t"
                  >
                    <button
                      type="button"
                      onClick={() => goTo(i)}
                      aria-current={on}
                      className="group flex w-full items-baseline gap-5 py-[clamp(0.3rem,1.2vh,0.75rem)] text-left"
                    >
                      <span
                        className={cn(
                          "w-6 text-sm tabular-nums transition-colors duration-500",
                          on ? "text-acid" : "text-ink-faint",
                        )}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={cn(
                          "text-[clamp(1.05rem,min(1.9vw,3.3vh),2rem)] font-bold tracking-tight transition-colors duration-500",
                          on
                            ? "text-ink"
                            : "text-ink-faint group-hover:text-ink-soft",
                        )}
                      >
                        {item.title}
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.p
                          key="desc"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            duration: 0.45,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="overflow-hidden pl-11 text-ink-muted"
                        >
                          <span className="block max-w-md pb-[clamp(0.4rem,1.6vh,1rem)] text-[clamp(0.85rem,1.9vh,1rem)]">
                            {item.description}
                          </span>
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* imagem */}
          <div className="relative min-h-0 overflow-hidden rounded-sm bg-surface lg:col-span-7">
            <AnimatePresence initial={false}>
              <motion.div
                key={current.image}
                className="absolute inset-0"
                initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
                animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
                exit={{ opacity: 1 }}
                transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
              >
                <motion.div
                  className="absolute inset-0"
                  initial={{ scale: 1.25 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* o Next entrega a foto já no tamanho da tela de quem visita (bem menor no celular) */}
                  <Image
                    src={current.image}
                    alt={current.imageAlt}
                    fill
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    unoptimized={!current.image.startsWith("/media/")}
                    className="object-cover"
                  />
                </motion.div>
              </motion.div>
            </AnimatePresence>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />

            <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-6 md:inset-x-7 md:bottom-7">
              <div className="pr-16 lg:hidden">
                <p className="text-2xl font-bold tracking-tight">
                  {current.title}
                </p>
                <p className="mt-2 max-w-md text-sm text-ink-soft">
                  {current.description}
                </p>
              </div>
              <p className="ml-auto hidden shrink-0 text-sm font-medium tabular-nums text-ink-soft lg:block">
                <span className="text-ink">
                  {String(active + 1).padStart(2, "0")}
                </span>{" "}
                / {String(items.length).padStart(2, "0")}
              </p>
            </div>
            {/* progresso em segmentos: o atual enche com a rolagem e, ao chegar em 100%, entra a próxima imagem */}
            <div className="absolute inset-x-5 top-1.5 flex gap-1.5 md:inset-x-7 md:top-3">
              {items.map((item, i) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={item.title}
                  className="flex-1 py-3.5"
                >
                  <Segment
                    progress={scrollYProgress}
                    index={i}
                    count={items.length}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Um segmento da barra: vai de 0 a 100% enquanto a pessoa rola pelo trecho do item. */
function Segment({
  progress,
  index,
  count,
}: {
  progress: MotionValue<number>;
  index: number;
  count: number;
}) {
  const fill = useTransform(progress, (p) =>
    Math.min(1, Math.max(0, p * count - index)),
  );
  return (
    <span className="block h-1 overflow-hidden rounded-full bg-white/25">
      <motion.span
        className="block h-full origin-left bg-acid shadow-[0_0_8px_var(--acid)]"
        style={{ scaleX: fill }}
      />
    </span>
  );
}
