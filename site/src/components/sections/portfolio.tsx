"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import type { VideoItem } from "@/lib/content";
import { getLenis } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { RevealGroup, RevealText } from "@/components/motion/reveal";

function VideoCard({
  item,
  index,
  onOpen,
}: {
  item: VideoItem;
  index: number;
  onOpen: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const card = useRef<HTMLButtonElement>(null);
  const [playing, setPlaying] = useState(false);

  const previewSrc = item.preview || item.src;
  const play = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.getAttribute("src") !== previewSrc) v.src = previewSrc;
    v.play()
      .then(() => setPlaying(true))
      .catch(() => {});
  }, [previewSrc]);
  const stop = useCallback(() => {
    video.current?.pause();
    setPlaying(false);
  }, []);

  // no celular não existe hover: toca o preview enquanto o card está na tela
  useEffect(() => {
    if (window.matchMedia("(hover: hover)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => (e.isIntersecting ? play() : stop()),
      { threshold: 0.6 },
    );
    if (card.current) io.observe(card.current);
    return () => io.disconnect();
  }, [play, stop]);

  return (
    <button
      ref={card}
      type="button"
      data-reveal
      data-cursor="Play"
      onClick={onOpen}
      onPointerEnter={(e) => e.pointerType === "mouse" && play()}
      onPointerLeave={(e) => e.pointerType === "mouse" && stop()}
      className={cn(
        "group relative aspect-[4/3] w-full overflow-hidden rounded-sm bg-surface text-left lg:aspect-auto lg:h-full",
      )}
    >
      {item.poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.poster}
          alt=""
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
        />
      )}
      <video
        ref={video}
        muted
        loop
        playsInline
        preload="none"
        className={cn(
          "absolute inset-0 h-full w-full object-cover transition-opacity duration-500",
          playing ? "opacity-100" : "opacity-0",
        )}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/5 to-black/55" />
      <div className="hud-corners absolute inset-3 opacity-0 transition-opacity duration-500 [--s:12px] group-hover:opacity-100" />

      <div className="absolute top-4 left-4 flex items-center gap-2 text-xs font-medium text-ink-soft">
        <span
          className={cn(
            "size-1.5 rounded-full",
            playing ? "animate-blink bg-rec" : "bg-ink-faint",
          )}
        />
        {String(index + 1).padStart(2, "0")} · {item.category}
      </div>

      <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-4">
        <h3 className="text-xl leading-tight font-bold tracking-tight md:text-2xl">
          {item.title}
        </h3>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-acid text-black transition-transform duration-500 group-hover:scale-110 md:size-12">
          <Play className="size-4 translate-x-px fill-current" />
        </span>
      </div>
    </button>
  );
}

export function Portfolio({ items }: { items: VideoItem[] }) {
  const [open, setOpen] = useState<VideoItem | null>(null);

  useEffect(() => {
    const lenis = getLenis();
    if (open) lenis?.stop();
    else lenis?.start();
  }, [open]);

  return (
    <section
      id="portfolio"
      className="relative py-24 md:py-32 lg:flex lg:h-svh lg:min-h-[38rem] lg:flex-col lg:pt-28 lg:pb-[clamp(1.5rem,4vh,3rem)]"
    >
      {/* no desktop a seção inteira cabe numa tela: 3 colunas x 2 linhas que dividem a altura que sobra */}
      <div className="container-x lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
        <div className="mb-12 flex flex-col gap-6 md:mb-16 md:flex-row md:items-end md:justify-between lg:mb-[clamp(1rem,3.5vh,2.5rem)]">
          <RevealText className="font-display max-w-[14ch] text-[clamp(2.25rem,min(5vw,8vh),5rem)] leading-[0.92] font-black">
            Projetos em <span className="text-acid">movimento.</span>
          </RevealText>
          <div
            data-drone-slot="portfolio"
            aria-hidden
            className="hidden self-stretch md:block md:flex-1"
          />
          <p className="max-w-sm text-ink-muted">
            <span className="hidden [@media(hover:hover)]:inline">
              Passe o mouse para ver em ação.{" "}
            </span>
            Clique para assistir completo.
          </p>
        </div>

        <RevealGroup
          className="grid gap-3 sm:grid-cols-2 lg:min-h-0 lg:flex-1 lg:grid-cols-3 lg:grid-rows-2"
          stagger={0.07}
        >
          {items.map((item, i) => (
            <VideoCard
              key={item.id}
              item={item}
              index={i}
              onOpen={() => setOpen(item)}
            />
          ))}
        </RevealGroup>
      </div>

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="w-[min(92vw,calc(82vh*4/3))] max-w-none gap-0 overflow-hidden rounded-sm border border-line-strong bg-black p-0 sm:max-w-none">
          <DialogTitle className="sr-only">{open?.title}</DialogTitle>
          {open && (
            <video
              key={open.src}
              src={open.src}
              poster={open.poster}
              controls
              autoPlay
              playsInline
              className="aspect-[4/3] max-h-[82vh] w-full bg-black object-contain"
            />
          )}
          <div className="flex items-center justify-between px-4 py-3 text-sm text-ink-muted">
            <span>{open?.category}</span>
            <span className="text-ink">{open?.title}</span>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
