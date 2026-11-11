"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Info, Loader2, LogOut, Save } from "lucide-react";
import { toast } from "sonner";
import { logout, saveSiteContent } from "@/app/admin/actions";
import { SERVICE_TITLES, type SiteContent } from "@/lib/content";
import { CONVERTERS, MAX_MB } from "@/lib/uploads";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toaster } from "@/components/ui/sonner";
import { MediaSlot } from "./media-slot";

/**
 * Painel do Roger: só SUBSTITUI os vídeos do portfólio, as fotos da galeria e as fotos dos serviços.
 * Não dá para adicionar, remover, reordenar nem editar textos (o servidor também garante isso).
 */
export function Dashboard({ initial }: { initial: SiteContent }) {
  const router = useRouter();
  const [content, setContent] = useState(initial);
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(initial));
  const [saving, startSaving] = useTransition();
  const dirty = JSON.stringify(content) !== savedJson;

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const replaceVideo = (i: number, src: string, poster?: string) =>
    setContent((c) => ({
      ...c,
      portfolio: c.portfolio.map((p, j) =>
        j === i
          ? { ...p, src, poster, preview: undefined, mobile: undefined, hero: undefined }
          : p,
      ),
    }));
  const replacePhoto = (i: number, src: string) => {
    setContent((c) => ({
      ...c,
      gallery: c.gallery.map((g, j) =>
        j === i ? { ...g, src, wide: undefined } : g,
      ),
    }));
    // foto deitada ganha card mais largo no site
    const img = new Image();
    img.onload = () => {
      const wide = img.naturalWidth > img.naturalHeight || undefined;
      setContent((c) => ({
        ...c,
        gallery: c.gallery.map((g, j) =>
          j === i && g.src === src ? { ...g, wide } : g,
        ),
      }));
    };
    img.src = src;
  };

  const replaceService = (i: number, image: string) =>
    setContent((c) => ({ ...c, services: c.services.map((s, j) => (j === i ? { ...s, image } : s)) }));

  function save() {
    startSaving(async () => {
      const res = await saveSiteContent(content);
      if (res.ok) {
        setSavedJson(JSON.stringify(content));
        toast.success("Publicado! O site já está atualizado.");
      } else {
        toast.error(res.error);
      }
    });
  }

  async function exit() {
    if (
      dirty &&
      !window.confirm("Você tem alterações não salvas. Sair mesmo assim?")
    )
      return;
    await logout();
    router.refresh();
  }

  return (
    <div className="min-h-svh bg-canvas pb-32">
      <Toaster theme="dark" position="top-center" richColors />

      <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/logo-white.png"
              alt="Roger FPV"
              className="h-7 w-auto"
            />
            <span className="hidden text-sm text-ink-muted sm:inline">
              Painel
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<a href="/" target="_blank" rel="noopener noreferrer" />}
            >
              <ExternalLink /> Ver site
            </Button>
            <Button variant="ghost" size="sm" onClick={exit}>
              <LogOut /> Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-8">
        <h1 className="text-2xl font-bold">Olá, Roger 👋</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Clique em <strong className="text-ink">Trocar</strong> no vídeo ou
          foto que quer substituir, envie o arquivo novo e depois clique em{" "}
          <strong className="text-ink">Salvar e publicar</strong>.
        </p>

        <Tabs defaultValue="portfolio" className="mt-8">
          <TabsList
            variant="line"
            className="mb-8 w-full justify-start gap-2 border-b border-line pb-px"
          >
            <TabsTrigger value="portfolio" className="flex-none px-4">
              Vídeos do portfólio
            </TabsTrigger>
            <TabsTrigger value="galeria" className="flex-none px-4">
              Fotos da galeria
            </TabsTrigger>
            <TabsTrigger value="servicos" className="flex-none px-4">
              Fotos dos serviços
            </TabsTrigger>
          </TabsList>

          <TabsContent value="portfolio">
            <p className="mb-6 max-w-2xl text-sm text-ink-muted">
              Esses vídeos aparecem no portfólio e também se alternam no topo do
              site. Passe o mouse para ver cada um.
            </p>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {content.portfolio.map((v, i) => (
                <div
                  key={v.id}
                  className="rounded-xl border border-line bg-surface p-3"
                >
                  <MediaSlot
                    type="video"
                    aspect="aspect-[4/3]"
                    src={v.src}
                    poster={v.poster}
                    onChange={(m) => replaceVideo(i, m.src, m.poster)}
                  />
                  <p className="mt-3 font-medium">{v.title}</p>
                  <p className="text-sm text-ink-muted">{v.category}</p>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="galeria">
            <p className="mb-6 max-w-2xl text-sm text-ink-muted">
              Fotos da rolagem horizontal da galeria.
            </p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {content.gallery.map((p, i) => (
                <MediaSlot
                  key={p.id}
                  type="image"
                  compact
                  aspect="aspect-[3/4]"
                  src={p.src}
                  onChange={(m) => replacePhoto(i, m.src)}
                />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="servicos">
            <p className="mb-6 max-w-2xl text-sm text-ink-muted">
              Foto que aparece ao lado de cada serviço, na parte &quot;Um drone certo para cada tipo de cena&quot;. Fotos em pé
              ou quase quadradas encaixam melhor.
            </p>
            <div className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-4">
              {content.services.map((s, i) => (
                <div key={s.id} className="rounded-xl border border-line bg-surface p-3">
                  <MediaSlot type="image" compact aspect="aspect-[4/5]" src={s.image} onChange={(m) => replaceService(i, m.src)} />
                  <p className="mt-3 text-sm font-medium">
                    <span className="mr-2 text-ink-faint tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    {SERVICE_TITLES[s.id] ?? s.id}
                  </p>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* aviso de formatos */}
        <aside className="mt-14 flex gap-4 rounded-xl border border-acid/30 bg-acid/5 p-5 text-sm">
          <Info className="mt-0.5 size-5 shrink-0 text-acid" />
          <div className="space-y-2 text-ink-soft">
            <p className="font-semibold text-ink">Formatos aceitos</p>
            <p>
              <strong className="text-ink">Fotos:</strong> somente{" "}
              <strong className="text-ink">.webp</strong>, até {MAX_MB.fotos}{" "}
              MB. <strong className="text-ink">Vídeos:</strong> somente{" "}
              <strong className="text-ink">.mp4</strong> (ou .webm), até{" "}
              {MAX_MB.videos} MB, de preferência em 1080p.
            </p>
            <p>
              <strong className="text-ink">Por quê?</strong> Esses formatos
              deixam os arquivos bem menores sem perder qualidade visível. Assim
              o site continua leve, abre rápido e não pesa em nenhum celular,
              nem no plano de dados de quem visita.
            </p>
            <p>
              Sua foto ou vídeo está em outro formato? Converta grátis:{" "}
              <a
                href={CONVERTERS.foto.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-acid underline-offset-4 hover:underline"
              >
                {CONVERTERS.foto.name}
              </a>{" "}
              para fotos (escolha WebP) e{" "}
              <a
                href={CONVERTERS.video.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-acid underline-offset-4 hover:underline"
              >
                {CONVERTERS.video.name}
              </a>{" "}
              para vídeos (escolha MP4).
            </p>
          </div>
        </aside>
      </main>

      {/* barra de salvar */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-line-strong bg-surface/95 backdrop-blur-xl transition-transform duration-300 ${dirty ? "translate-y-0" : "translate-y-full"}`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <p className="text-sm">
            <span className="mr-2 inline-block size-2 rounded-full bg-acid" />
            Alterações ainda não publicadas
          </p>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              onClick={() => setContent(JSON.parse(savedJson))}
              disabled={saving}
            >
              Desfazer
            </Button>
            <Button onClick={save} disabled={saving} className="font-semibold">
              {saving ? <Loader2 className="animate-spin" /> : <Save />}
              Salvar e publicar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
