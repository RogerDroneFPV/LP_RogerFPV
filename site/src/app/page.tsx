import { Suspense } from "react";
import { connection } from "next/server";
import { getContent } from "@/lib/storage";
import { Cursor } from "@/components/motion/cursor";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { DroneFlight } from "@/components/motion/drone-flight";
import { Preloader } from "@/components/motion/preloader";
import { Nav } from "@/components/sections/nav";
import { Hero } from "@/components/sections/hero";
import { About } from "@/components/sections/about";
import { Fleet } from "@/components/sections/fleet";
import { Services } from "@/components/sections/services";
import { Portfolio } from "@/components/sections/portfolio";
import { Gallery } from "@/components/sections/gallery";
import { Clients } from "@/components/sections/clients";
import { Contact, FloatingWhatsApp, Footer } from "@/components/sections/contact";

export default function Home() {
  return (
    <>
      {/* fora do Suspense: aparece já no primeiro HTML, antes do conteúdo chegar */}
      <Preloader />
      <Suspense fallback={<div className="h-svh bg-canvas" />}>
        <Site />
      </Suspense>
    </>
  );
}

/** O conteúdo vem do painel, então é lido a cada visita (troca no admin aparece na hora). */
async function Site() {
  await connection();
  const content = await getContent();

  return (
    <>
      <SmoothScroll />
      <Cursor />
      <DroneFlight />
      <div className="grain" aria-hidden />
      <Nav />
      <main>
        <Hero hero={content.hero} portfolio={content.portfolio} />
        <About photo={content.about.photo} />
        <Fleet />
        <Services images={content.services} />
        <Portfolio items={content.portfolio} />
        <Gallery photos={content.gallery} />
        <Clients clients={content.clients} testimonials={content.testimonials} />
        <Contact />
      </main>
      <Footer />
      <FloatingWhatsApp />
    </>
  );
}
