"use client";

import { useRef, useState } from "react";
import { ImageIcon, Loader2, RefreshCw, Upload } from "lucide-react";
import { toast } from "sonner";
import { CONVERTERS, MAX_MB } from "@/lib/uploads";
import { cn } from "@/lib/utils";
import { compressImage, formatMB, inspectVideo, uploadFile } from "./upload";

export type UploadedMedia = { src: string; poster?: string };

export function MediaSlot({
  type,
  src,
  poster,
  onChange,
  aspect = "aspect-video",
  className,
  compact = false,
}: {
  type: "video" | "image";
  src?: string;
  poster?: string;
  onChange: (m: UploadedMedia) => void;
  aspect?: string;
  className?: string;
  compact?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [status, setStatus] = useState("");

  async function handle(file: File) {
    const kind = type === "image" ? "fotos" : "videos";
    const okType = type === "image" ? file.type === "image/webp" : ["video/mp4", "video/webm"].includes(file.type);
    if (!okType) {
      const conv = type === "image" ? CONVERTERS.foto : CONVERTERS.video;
      toast.error(type === "image" ? "Envie a foto em .webp" : "Envie o vídeo em .mp4", {
        description: `Esse arquivo está em outro formato. Converta grátis no ${conv.name} e envie de novo.`,
        action: { label: `Abrir ${conv.name}`, onClick: () => window.open(conv.url, "_blank", "noopener,noreferrer") },
        duration: 12000,
      });
      reset();
      return;
    }
    if (file.size > MAX_MB[kind] * 1024 * 1024) {
      toast.error(`Arquivo de ${formatMB(file.size)}. O limite é ${MAX_MB[kind]} MB.`, {
        description: type === "image" ? "Diminua a qualidade ou o tamanho no Squoosh." : "Exporte em 1080p ou diminua a qualidade.",
        duration: 10000,
      });
      reset();
      return;
    }
    setProgress(0);
    try {
      if (type === "image") {
        setStatus("Otimizando foto…");
        const { blob, name } = await compressImage(file);
        setStatus("Enviando…");
        const url = await uploadFile(blob, name, "fotos", setProgress);
        onChange({ src: url });
      } else {
        setStatus("Conferindo vídeo…");
        const info = await inspectVideo(file);
        if (
          !info.playable &&
          !window.confirm(
            "Este navegador não conseguiu abrir o vídeo. Ele pode não tocar em alguns celulares.\n\nO ideal é exportar em MP4 (H.264), 1080p. Enviar mesmo assim?",
          )
        ) {
          return;
        }
        let posterUrl: string | undefined;
        if (info.poster) {
          setStatus("Gerando capa…");
          posterUrl = await uploadFile(info.poster, file.name.replace(/\.[^.]+$/, "") + "-capa.webp", "videos");
        }
        setStatus("Enviando vídeo…");
        const url = await uploadFile(file, file.name, "videos", setProgress);
        onChange({ src: url, poster: posterUrl });
      }
      toast.success("Arquivo enviado! Clique em “Salvar e publicar” para ir ao ar.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha no envio.");
    } finally {
      reset();
    }
  }

  function reset() {
    setProgress(null);
    setStatus("");
    if (input.current) input.current.value = "";
  }

  const busy = progress !== null;

  return (
    <div className={cn("group relative overflow-hidden rounded-lg border border-line-strong bg-surface-2", aspect, className)}>
      {src ? (
        type === "video" ? (
          <video
            key={src}
            src={src}
            poster={poster}
            muted
            loop
            playsInline
            preload="metadata"
            onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
            onMouseLeave={(e) => e.currentTarget.pause()}
            className="h-full w-full object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-full w-full object-cover" />
        )
      ) : (
        <div className="flex h-full w-full items-center justify-center text-ink-faint">
          <ImageIcon className="size-8" />
        </div>
      )}

      <input
        ref={input}
        type="file"
        hidden
        accept={type === "video" ? "video/mp4,video/webm" : "image/webp"}
        onChange={(e) => e.target.files?.[0] && handle(e.target.files[0])}
      />

      {busy ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/75 p-4 text-center">
          <Loader2 className="size-6 animate-spin text-acid" />
          <p className="text-sm">{status}</p>
          <div className="h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-acid transition-[width]" style={{ width: `${Math.round((progress ?? 0) * 100)}%` }} />
          </div>
          <p className="hud text-ink-muted">{Math.round((progress ?? 0) * 100)}%</p>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className={cn(
            "absolute inline-flex items-center gap-2 rounded-full bg-acid font-semibold text-black shadow-lg transition-transform hover:scale-105",
            compact ? "right-2 bottom-2 px-3 py-1.5 text-xs" : "right-3 bottom-3 px-4 py-2 text-sm",
          )}
        >
          {src ? <RefreshCw className="size-3.5" /> : <Upload className="size-3.5" />}
          {src ? "Trocar" : "Enviar"}
        </button>
      )}
    </div>
  );
}
