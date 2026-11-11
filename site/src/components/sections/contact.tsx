"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Loader2, Mail, MapPin, Send } from "lucide-react";
import { type ContactState, sendContact } from "@/app/actions/contact";
import { site, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons";
import { RevealText } from "@/components/motion/reveal";
import { TextRoll } from "@/components/motion/text-roll";

const initial: ContactState = { status: "idle" };

function Field({
  name,
  label,
  error,
  className,
  ...props
}: {
  name: string;
  label: string;
  error?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn("group block", className)}>
      <span className="mb-2 block text-sm text-ink-muted transition-colors group-focus-within:text-acid">
        {label}
      </span>
      <input
        name={name}
        aria-invalid={!!error}
        className="w-full border-b border-line-strong bg-transparent py-3 text-lg outline-none transition-colors placeholder:text-ink-faint focus:border-acid aria-invalid:border-rec"
        {...props}
      />
      {error && <span className="mt-2 block text-sm text-rec">{error}</span>}
    </label>
  );
}

/** Seção de contato em verde: é o ponto de conversão, então foge do preto do resto do site. */
export function Contact() {
  const [state, action, pending] = useActionState(sendContact, initial);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "ok") form.current?.reset();
  }, [state]);

  return (
    <section
      id="contato"
      className="relative bg-acid py-24 text-black md:py-32 lg:pt-[clamp(6rem,14vh,8rem)] lg:pb-[clamp(2.5rem,6vh,5rem)]"
    >
      <div className="container-x grid gap-14 lg:grid-cols-12 lg:gap-12 xl:gap-20">
        <div className="lg:col-span-6">
          <RevealText className="font-display text-[clamp(2.5rem,5.6vw,6rem)] leading-[0.9] font-black">
            Bora tirar seu projeto do chão?
          </RevealText>
          <p className="mt-8 max-w-md text-lg text-black/70">
            Conta o que você precisa: data, local e tipo de evento. Respondo com
            um orçamento sob medida.
          </p>

          <div className="mt-12 flex max-w-lg flex-col gap-3">
            <a
              href={whatsappLink()}
              target="_blank"
              rel="noopener"
              className="group relative flex w-full items-center justify-between rounded-full bg-black py-4 pr-6 pl-5 text-acid transition-colors hover:bg-black/85"
            >
              <span className="flex items-center gap-4">
                <WhatsAppIcon className="size-6" />
                <span className="text-lg font-semibold">
                  {site.whatsappDisplay}
                </span>
              </span>
              <ArrowUpRight className="size-5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
            </a>
            <a
              href={`mailto:${site.email}`}
              className="group relative flex w-full items-center justify-between rounded-full border border-black/25 py-4 pr-6 pl-5 transition-colors hover:border-black"
            >
              <span className="flex items-center gap-4">
                <Mail className="size-6" strokeWidth={1.6} />
                <span className="text-lg">{site.email}</span>
              </span>
              <ArrowUpRight className="size-5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
            </a>
            <div className="flex items-start gap-4 px-5 pt-4 text-black/70">
              <MapPin className="mt-0.5 size-6 shrink-0" strokeWidth={1.6} />
              <p>
                Base em{" "}
                <span className="font-semibold text-black">Ariquemes (RO)</span>
                . Atendo todo o estado, incluindo{" "}
                {site.cities.slice(1).join(", ")} e região, e viajo para outros
                estados.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <form
            ref={form}
            action={action}
            noValidate
            className="relative rounded-2xl bg-canvas p-6 text-ink md:p-10 lg:p-[clamp(1.5rem,4.5vh,2.5rem)]"
          >
            <p className="mb-10 text-lg font-semibold lg:mb-[clamp(1rem,3.5vh,2.5rem)]">
              Pedido de orçamento
            </p>

            {/* honeypot anti-spam */}
            <input
              type="text"
              name="empresa_site"
              tabIndex={-1}
              autoComplete="off"
              className="absolute -left-[9999px]"
              aria-hidden
            />

            <div className="grid gap-8 md:grid-cols-2 lg:gap-y-[clamp(1rem,3.5vh,2rem)]">
              <Field
                name="nome"
                label="Nome"
                defaultValue={state.values?.nome}
                autoComplete="name"
                placeholder="Seu nome"
                required
                error={state.fieldErrors?.nome}
                className="md:col-span-2"
              />
              <Field
                name="telefone"
                label="Telefone / WhatsApp"
                defaultValue={state.values?.telefone}
                type="tel"
                autoComplete="tel"
                placeholder="(69) 9 0000-0000"
                required
                error={state.fieldErrors?.telefone}
              />
              <Field
                name="email"
                label="E-mail"
                defaultValue={state.values?.email}
                type="email"
                autoComplete="email"
                placeholder="voce@email.com"
                required
                error={state.fieldErrors?.email}
              />
              <label className="group block md:col-span-2">
                <span className="mb-2 block text-sm text-ink-muted transition-colors group-focus-within:text-acid">
                  Mensagem
                </span>
                <textarea
                  name="mensagem"
                  defaultValue={state.values?.mensagem}
                  rows={3}
                  required
                  aria-invalid={!!state.fieldErrors?.mensagem}
                  placeholder="Tipo de evento, data, cidade…"
                  className="w-full resize-none border-b border-line-strong bg-transparent py-3 text-lg outline-none transition-colors placeholder:text-ink-faint focus:border-acid aria-invalid:border-rec"
                />
                {state.fieldErrors?.mensagem && (
                  <span className="mt-2 block text-sm text-rec">
                    {state.fieldErrors.mensagem}
                  </span>
                )}
              </label>
            </div>

            <div className="mt-10 lg:mt-[clamp(1.25rem,4vh,2.5rem)] flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p
                aria-live="polite"
                className={cn(
                  "text-sm",
                  state.status === "ok" ? "text-acid" : "text-rec",
                )}
              >
                {state.message}
              </p>
              <button
                type="submit"
                disabled={pending}
                className="inline-flex items-center justify-center gap-3 rounded-full bg-acid px-7 py-4 font-semibold text-black transition-transform hover:scale-[1.03] disabled:opacity-60"
              >
                {pending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
                {pending ? "Enviando…" : "Enviar mensagem"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

/**
 * "ROGER.FPV" gigante: o tamanho da fonte é calculado para ocupar exatamente a largura do container
 * (nunca corta), e no hover as letras giram (Text Roll) e voltam em verde.
 */
function Wordmark() {
  const wrap = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<number>();
  const [roll, setRoll] = useState({ run: 0, hot: false });

  useEffect(() => {
    const fit = () => {
      if (!wrap.current || !measure.current) return;
      setSize(
        Math.floor(
          (100 * wrap.current.clientWidth) / measure.current.offsetWidth,
        ) - 1,
      );
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (wrap.current) ro.observe(wrap.current);
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, []);

  const word = "ROGER.FPV";
  const cls = "leading-[0.8] font-black tracking-[-0.06em] whitespace-nowrap";
  const on = "text-acid";
  const off = "text-ink";

  return (
    <div ref={wrap} className="relative mt-20 select-none" aria-hidden>
      <span
        ref={measure}
        className={cn(cls, "invisible absolute top-0 left-0 text-[100px]")}
      >
        {word}
      </span>
      <p
        className={cn(cls, "cursor-default", roll.run === 0 && off)}
        style={{ fontSize: size, visibility: size ? "visible" : "hidden" }}
        onMouseEnter={() => setRoll((r) => ({ run: r.run + 1, hot: true }))}
        onMouseLeave={() => setRoll((r) => ({ run: r.run + 1, hot: false }))}
      >
        {roll.run === 0 ? (
          word
        ) : (
          <TextRoll
            key={roll.run}
            duration={0.35}
            getEnterDelay={(i) => i * 0.035}
            getExitDelay={(i) => i * 0.035 + 0.12}
            outgoingClassName={roll.hot ? off : on}
            incomingClassName={roll.hot ? on : off}
          >
            {word}
          </TextRoll>
        )}
      </p>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="relative overflow-hidden pt-20 pb-8">
      <div className="container-x">
        <div className="flex flex-col gap-12 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/logo-white.webp"
              alt="Roger FPV"
              width={800}
              height={202}
              loading="lazy"
              className="h-12 w-auto"
            />
            <p className="mt-6 text-ink-muted">
              Filmagem aérea com drones FPV e estabilizados. {site.base}.
            </p>
          </div>
          {/* espaço onde o drone 3D pousa */}
          <div
            data-drone-slot="footer"
            aria-hidden
            className="h-56 md:h-auto md:min-h-64 md:flex-1 md:self-stretch"
          />
          <div className="grid grid-cols-2 gap-10 text-sm sm:gap-20">
            <div>
              <p className="mb-4 text-ink-muted">Contato</p>
              <ul className="space-y-2 text-ink-soft">
                <li>
                  <a
                    href={whatsappLink()}
                    target="_blank"
                    rel="noopener"
                    className="hover:text-acid"
                  >
                    {site.whatsappDisplay}
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${site.email}`}
                    className="break-all hover:text-acid"
                  >
                    {site.email}
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <p className="mb-4 text-ink-muted">Redes</p>
              <div className="flex gap-2">
                <a
                  href={site.instagram}
                  target="_blank"
                  rel="noopener"
                  aria-label="Instagram"
                  className="flex size-11 items-center justify-center rounded-full border border-line-strong transition-colors hover:border-acid hover:text-acid"
                >
                  <InstagramIcon className="size-5" />
                </a>
                <a
                  href={whatsappLink()}
                  target="_blank"
                  rel="noopener"
                  aria-label="WhatsApp"
                  className="flex size-11 items-center justify-center rounded-full border border-line-strong transition-colors hover:border-acid hover:text-acid"
                >
                  <WhatsAppIcon className="size-5" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <Wordmark />

        <div className="mt-8 flex flex-col gap-2 text-sm text-ink-muted sm:flex-row sm:justify-between">
          <span>
            © {new Date().getFullYear()} Roger.FPV. Todos os direitos
            reservados.
          </span>
          <span>{site.base}</span>
        </div>
      </div>
    </footer>
  );
}

export function FloatingWhatsApp() {
  return (
    <a
      href={whatsappLink()}
      target="_blank"
      rel="noopener"
      aria-label="Falar no WhatsApp"
      className="fixed right-5 bottom-5 z-40 flex size-14 items-center justify-center rounded-full bg-acid text-black shadow-[0_10px_40px_-10px_var(--acid-glow)] ring-1 ring-black/10 transition-transform hover:scale-110"
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-acid opacity-25" />
      <WhatsAppIcon className="relative size-7" />
    </a>
  );
}
