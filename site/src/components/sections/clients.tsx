"use client";

import type { Client, Testimonial } from "@/lib/content";
import { RevealGroup } from "@/components/motion/reveal";

/** Faixa discreta: são poucos clientes, então eles aparecem como assinatura, não como destaque. */
export function Clients({ clients, testimonials }: { clients: Client[]; testimonials: Testimonial[] }) {
  if (!clients.length && !testimonials.length) return null;

  return (
    <section id="clientes" className="relative py-16 md:py-20">
      <div className="container-x">
        {clients.length > 0 && (
          <RevealGroup className="flex flex-col gap-5 border-y border-line py-8 md:flex-row md:items-center md:gap-12">
            <p data-reveal className="shrink-0 text-sm text-ink-muted">
              Já confiaram no meu trabalho
            </p>
            <ul data-reveal className="flex flex-wrap items-center gap-x-10 gap-y-4">
              {clients.map((c) =>
                c.logo ? (
                  <li key={c.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.logo} alt={c.name} className="h-8 w-auto opacity-50 grayscale transition hover:opacity-100 hover:grayscale-0" />
                  </li>
                ) : (
                  <li key={c.id} className="text-lg font-semibold tracking-tight text-ink-faint transition-colors hover:text-ink-soft">
                    {c.name}
                  </li>
                ),
              )}
            </ul>
          </RevealGroup>
        )}

        {testimonials.length > 0 && (
          <RevealGroup className="mt-14 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {testimonials.map((t) => (
              <figure key={t.id} data-reveal className="flex flex-col justify-between rounded-sm border border-line bg-surface p-7">
                <blockquote className="text-lg leading-relaxed text-ink-soft">“{t.quote}”</blockquote>
                <figcaption className="mt-8 border-t border-line pt-5">
                  <p className="font-semibold">{t.name}</p>
                  {t.role && <p className="mt-1 text-sm text-ink-muted">{t.role}</p>}
                </figcaption>
              </figure>
            ))}
          </RevealGroup>
        )}
      </div>
    </section>
  );
}
