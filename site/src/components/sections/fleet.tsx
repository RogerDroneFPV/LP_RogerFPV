"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { getLenis } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type Drone = {
  name: string;
  type: string;
  use: string;
  /** recorte com fundo transparente, em public/media/frota */
  image: string;
};

const FLEET: Drone[] = [
  { name: "Manta 5 SE", type: 'FPV 5"', use: "Perseguição em alta velocidade, até 150 km/h.", image: "/media/frota/manta-5-se.webp" },
  { name: "Volador 3.5", type: 'FPV 3.5"', use: "Freestyle ágil e fluido, para takes cheios de movimento.", image: "/media/frota/volador-35.webp" },
  { name: "Velociraptor 3.0", type: 'FPV 3"', use: "Rápido e compacto, para voos bem próximos da ação.", image: "/media/frota/velociraptor-30.webp" },
  { name: "Cinelog 2.5", type: "Cinewhoop", use: "Protegido para voar perto de pessoas, ideal em eventos.", image: "/media/frota/cinelog-25.webp" },
  { name: "FlyLens 85", type: "Micro 85 mm", use: "Pequeno o bastante para atravessar salões e ambientes internos.", image: "/media/frota/flylens-85.webp" },
  { name: "DJI Mini 5 Pro", type: "Estabilizado", use: "Imagens suaves e fotos aéreas de alta qualidade.", image: "/media/frota/dji-mini-5-pro.webp" },
];

const EASE = [0.22, 1, 0.36, 1] as const;

export function Fleet() {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    setActive(Math.min(FLEET.length - 1, Math.max(0, Math.floor(p * FLEET.length))));
  });

  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const y = top + ((el.offsetHeight - window.innerHeight) * (i + 0.5)) / FLEET.length;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  };

  const d = FLEET[active];

  return (
    <section id="frota" className="relative bg-surface">
      <div ref={ref} style={{ height: `${FLEET.length * 60 + 100}svh` }}>
        <div className="sticky top-0 flex h-svh flex-col overflow-hidden">
          <div className="container-x grid h-full grid-rows-[auto_1fr_auto] gap-6 pt-24 pb-8 lg:grid-cols-12 lg:grid-rows-1 lg:gap-10 lg:pt-28 lg:pb-12">
            {/* lista de modelos */}
            <div className="flex flex-col justify-center lg:col-span-4">
              <h2 className="font-display text-[clamp(2.25rem,4vw,4rem)] leading-[0.95] font-black">A frota</h2>
              <p className="mt-4 max-w-sm text-ink-muted">Seis drones, cada um pensado para um tipo de cena.</p>
              <ol className="mt-8 hidden lg:block">
                {FLEET.map((item, i) => {
                  const on = i === active;
                  return (
                    <li key={item.name}>
                      <button
                        type="button"
                        onClick={() => goTo(i)}
                        aria-current={on}
                        className="group flex w-full items-center justify-between gap-4 border-b border-line py-3.5 text-left"
                      >
                        <span className="flex items-center gap-3">
                          <span className={cn("h-px bg-acid transition-all duration-500", on ? "w-6" : "w-0")} />
                          <span
                            className={cn(
                              "text-lg font-semibold tracking-tight transition-colors duration-500",
                              on ? "text-ink" : "text-ink-faint group-hover:text-ink-soft",
                            )}
                          >
                            {item.name}
                          </span>
                        </span>
                        <span className={cn("text-sm transition-colors duration-500", on ? "text-acid" : "text-ink-faint")}>{item.type}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* palco do drone */}
            <div className="relative min-h-0 lg:col-span-8">
              {/* nome do modelo gigante, vazado, ao fundo */}
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.p
                  key={d.name}
                  aria-hidden
                  className="text-outline pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[clamp(4rem,11vw,11rem)] leading-none font-black tracking-[-0.05em] whitespace-nowrap select-none"
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -40 }}
                  transition={{ duration: 0.6, ease: EASE }}
                >
                  {d.name}
                </motion.p>
              </AnimatePresence>

              <div className="absolute top-1/2 left-1/2 size-[min(60vw,32rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-acid/10 blur-3xl" />

              <AnimatePresence initial={false}>
                <motion.div
                  key={d.image}
                  className="absolute inset-0 flex items-center justify-center"
                  initial={{ opacity: 0, x: "45%", y: "8%", rotate: 14, scale: 0.7, filter: "blur(12px)" }}
                  animate={{ opacity: 1, x: "0%", y: "0%", rotate: 0, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, x: "-45%", y: "-10%", rotate: -14, scale: 0.75, filter: "blur(12px)" }}
                  transition={{ duration: 0.9, ease: EASE }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={d.image}
                    alt={`Drone ${d.name}`}
                    width={1400}
                    height={1000}
                    decoding="async"
                    className="max-h-[78%] max-w-[88%] object-contain drop-shadow-[0_40px_60px_rgba(0,0,0,0.6)]"
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            {/* detalhes do modelo ativo */}
            <div className="flex items-end justify-between gap-6 lg:col-span-12 lg:-mt-4">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={d.name}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.4, ease: EASE }}
                >
                  <p className="text-2xl font-bold tracking-tight md:text-3xl">
                    {d.name} <span className="text-acid">{d.type}</span>
                  </p>
                  <p className="mt-1 max-w-md text-ink-muted">{d.use}</p>
                </motion.div>
              </AnimatePresence>
              <div className="flex shrink-0 items-center gap-1.5 pr-16">
                {FLEET.map((item, i) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={item.name}
                    className="p-1.5"
                  >
                    <span className={cn("block h-1.5 rounded-full transition-all duration-500", i === active ? "w-8 bg-acid" : "w-1.5 bg-ink-faint")} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
