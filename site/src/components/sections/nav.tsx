"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { gsap, scrollToTarget, useGSAP } from "@/lib/gsap";
import { whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/icons";

const LINKS = [
  { href: "#sobre", label: "Sobre" },
  { href: "#frota", label: "Frota" },
  { href: "#servicos", label: "Serviços" },
  { href: "#portfolio", label: "Portfólio" },
  { href: "#galeria", label: "Galeria" },
  { href: "#contato", label: "Contato" },
];

export function Nav() {
  const ref = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
  }, [open]);

  useGSAP(
    () => {
      gsap.from(ref.current, {
        yPercent: -120,
        duration: 1.2,
        delay: 0.3,
        ease: "expo.out",
      });
    },
    { scope: ref },
  );

  const go = (href: string) => {
    setOpen(false);
    scrollToTarget(href);
  };

  return (
    <>
      <header ref={ref} className="container-x fixed inset-x-0 top-0 z-50 pt-4">
        <nav
          className={cn(
            "flex items-center justify-between rounded-full border py-2.5 pr-2.5 pl-5 transition-all duration-500 md:pl-6",
            scrolled || open
              ? "border-line-strong bg-canvas/70 backdrop-blur-xl"
              : "border-transparent bg-transparent",
          )}
        >
          <a
            href="#hero"
            onClick={(e) => (e.preventDefault(), go("#hero"))}
            aria-label="Roger.FPV, voltar ao início"
            className="-my-1 flex items-center py-2"
          >
            <Image
              src="/brand/logo-white.png"
              alt="Roger FPV"
              width={800}
              height={202}
              priority
              sizes="130px"
              className="h-7 w-auto md:h-8"
            />
          </a>

          <ul className="hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={(e) => (e.preventDefault(), go(l.href))}
                  className="group relative px-3.5 py-2 text-sm text-ink-soft transition-colors hover:text-ink"
                >
                  {l.label}
                  <span className="absolute inset-x-3.5 bottom-1 h-px origin-left scale-x-0 bg-acid transition-transform duration-300 group-hover:scale-x-100" />
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <a
              href={whatsappLink()}
              target="_blank"
              rel="noopener"
              className="hidden items-center gap-2 rounded-full bg-acid px-4 py-2 text-sm font-semibold text-black transition-transform hover:scale-[1.03] sm:inline-flex"
            >
              <WhatsAppIcon className="size-4" />
              Orçamento
            </a>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-label={open ? "Fechar menu" : "Abrir menu"}
              className="relative flex size-10 items-center justify-center rounded-full border border-line-strong lg:hidden"
            >
              <span
                className={cn(
                  "absolute h-px w-4 bg-ink transition-transform",
                  open ? "rotate-45" : "-translate-y-1",
                )}
              />
              <span
                className={cn(
                  "absolute h-px w-4 bg-ink transition-transform",
                  open ? "-rotate-45" : "translate-y-1",
                )}
              />
            </button>
          </div>
        </nav>
      </header>

      {/* menu mobile: fica fora do <header> porque a animação de entrada dele (transform) prenderia o fixed na altura da barra */}
      <div
        data-lenis-prevent
        className={cn(
          "fixed inset-0 z-[49] flex flex-col justify-center overflow-y-auto bg-canvas/95 px-6 pt-28 pb-12 backdrop-blur-xl transition-all duration-500 lg:hidden",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <ul className="space-y-2">
          {LINKS.map((l, i) => (
            <li key={l.href}>
              <a
                href={l.href}
                onClick={(e) => (e.preventDefault(), go(l.href))}
                className="font-display flex items-baseline gap-4 text-4xl"
              >
                <span className="text-sm font-medium text-acid">0{i + 1}</span>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <a
          href={whatsappLink()}
          target="_blank"
          rel="noopener"
          className="mt-10 inline-flex items-center justify-center gap-2 rounded-full bg-acid px-6 py-4 font-semibold text-black"
        >
          <WhatsAppIcon className="size-5" /> Pedir orçamento no WhatsApp
        </a>
      </div>
    </>
  );
}
