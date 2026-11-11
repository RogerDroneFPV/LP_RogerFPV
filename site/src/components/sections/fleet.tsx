"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";

type Drone = {
  name: string;
  type: string;
  use: string;
  /** recorte com fundo transparente, em public/media/frota */
  image: string;
};

const FLEET: Drone[] = [
  {
    name: "Manta 5 SE",
    type: 'FPV 5"',
    use: "Perseguição em alta velocidade, até 150 km/h.",
    image: "/media/frota/manta-5-se.webp",
  },
  {
    name: "Volador 3.5",
    type: 'FPV 3.5"',
    use: "Freestyle ágil e fluido, para takes cheios de movimento.",
    image: "/media/frota/volador-35.webp",
  },
  {
    name: "Velociraptor 3.0",
    type: 'FPV 3"',
    use: "Rápido e compacto, para voos bem próximos da ação.",
    image: "/media/frota/velociraptor-30.webp",
  },
  {
    name: "Cinelog 2.5",
    type: "Cinewhoop",
    use: "Protegido para voar perto de pessoas, ideal em eventos.",
    image: "/media/frota/cinelog-25.webp",
  },
  {
    name: "FlyLens 85",
    type: "Micro 85 mm",
    use: "Pequeno o bastante para atravessar salões e ambientes internos.",
    image: "/media/frota/flylens-85.webp",
  },
  {
    name: "DJI Mini 5 Pro",
    type: "Estabilizado",
    use: "Imagens suaves e fotos aéreas de alta qualidade.",
    image: "/media/frota/dji-mini-5-pro.webp",
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

/** dir 1 = indo para o próximo (entra pela direita), -1 = voltando (entra pela esquerda) */
const SLIDE = {
  enter: (dir: number) => ({
    opacity: 0,
    x: `${45 * dir}%`,
    y: "8%",
    rotate: 14 * dir,
    scale: 0.7,
    filter: "blur(12px)",
  }),
  center: {
    opacity: 1,
    x: "0%",
    y: "0%",
    rotate: 0,
    scale: 1,
    filter: "blur(0px)",
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: `${-45 * dir}%`,
    y: "-10%",
    rotate: -14 * dir,
    scale: 0.75,
    filter: "blur(12px)",
  }),
};

/**
 * Frota: um drone por vez. A pessoa troca de modelo clicando na lista (desktop), nas setas,
 * nos pontinhos ou arrastando a imagem para o lado (celular). Não depende do scroll.
 */
export function Fleet() {
  const [[active, dir], setState] = useState<[number, number]>([0, 1]);
  const touchX = useRef<number | null>(null);
  const section = useRef<HTMLElement>(null);

  // quando a seção chega perto da tela, baixa os outros modelos para a troca ser instantânea
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        FLEET.forEach((f) => (new Image().src = f.image));
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const goTo = (i: number) => {
    if (i === active) return;
    setState([i, i > active ? 1 : -1]);
  };
  const step = (delta: number) =>
    setState(([a]) => [(a + delta + FLEET.length) % FLEET.length, delta]);

  const d = FLEET[active];

  return (
    <section
      ref={section}
      id="frota"
      className="relative overflow-hidden bg-surface"
    >
      <div className="container-x grid min-h-[44rem] grid-rows-[auto_1fr_auto] gap-6 pt-24 pb-10 lg:h-svh lg:max-h-[62rem] lg:grid-cols-12 lg:grid-rows-1 lg:gap-10 lg:pt-28 lg:pb-12">
        {/* lista de modelos */}
        <div className="flex flex-col justify-center lg:col-span-4">
          <h2 className="font-display text-[clamp(2.25rem,4vw,4rem)] leading-[0.95] font-black">
            A frota
          </h2>
          <p className="mt-4 max-w-sm text-ink-muted">
            Seis drones, cada um pensado para um tipo de cena.
          </p>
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
                      <span
                        className={cn(
                          "h-px bg-acid transition-all duration-500",
                          on ? "w-6" : "w-0",
                        )}
                      />
                      <span
                        className={cn(
                          "text-lg font-semibold tracking-tight transition-colors duration-500",
                          on
                            ? "text-ink"
                            : "text-ink-faint group-hover:text-ink-soft",
                        )}
                      >
                        {item.name}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "text-sm transition-colors duration-500",
                        on ? "text-acid" : "text-ink-faint",
                      )}
                    >
                      {item.type}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* palco do drone (arrastar para o lado troca de modelo) */}
        <div
          className="relative min-h-[20rem] touch-pan-y select-none lg:col-span-8 lg:min-h-0"
          onPointerDown={(e) => (touchX.current = e.clientX)}
          onPointerUp={(e) => {
            if (touchX.current === null) return;
            const dx = e.clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
          }}
          onPointerCancel={() => (touchX.current = null)}
        >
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

          <AnimatePresence initial={false} custom={dir}>
            <motion.div
              key={d.image}
              custom={dir}
              variants={SLIDE}
              initial="enter"
              animate="center"
              exit="exit"
              className="absolute inset-0 flex items-center justify-center"
              transition={{ duration: 0.9, ease: EASE }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={d.image}
                alt={`Drone ${d.name}`}
                width={1400}
                height={1000}
                decoding="async"
                draggable={false}
                className="max-h-[78%] max-w-[88%] object-contain drop-shadow-[0_40px_60px_rgba(0,0,0,0.6)]"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* detalhes do modelo ativo + navegação */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between lg:col-span-12 lg:-mt-4">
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
          <div className="flex shrink-0 items-center gap-1 lg:pr-16">
            <ArrowButton label="Drone anterior" onClick={() => step(-1)} flip />
            {FLEET.map((item, i) => (
              <button
                key={item.name}
                type="button"
                onClick={() => goTo(i)}
                aria-label={item.name}
                className="flex min-w-6 justify-center px-1 py-4"
              >
                <span
                  className={cn(
                    "block h-1.5 rounded-full transition-all duration-500",
                    i === active ? "w-8 bg-acid" : "w-1.5 bg-ink-faint",
                  )}
                />
              </button>
            ))}
            <ArrowButton label="Próximo drone" onClick={() => step(1)} />
          </div>
        </div>
      </div>
    </section>
  );
}

function ArrowButton({
  label,
  onClick,
  flip,
}: {
  label: string;
  onClick: () => void;
  flip?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex size-11 items-center justify-center rounded-full border border-line-strong text-ink transition-colors hover:border-acid hover:text-acid"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        className={cn("size-4", flip && "rotate-180")}
        aria-hidden
      >
        <path
          d="M5 12h14M13 6l6 6-6 6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
