import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { site } from "@/lib/site";
import "./globals.css";

// Fonte única do site: Inter, variando só o peso
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: "Roger.FPV | Filmagem aérea com drone FPV em Rondônia",
  description:
    "Captação aérea com drones FPV e estabilizados para casamentos, eventos, rodeios, motocross, empresas e publicidade. Base em Ariquemes (RO), atendendo todo o Brasil.",
  keywords: ["drone FPV", "filmagem aérea", "Ariquemes", "Rondônia", "drone casamento", "drone eventos", "Porto Velho"],
  openGraph: {
    title: "Roger.FPV | Imagens aéreas que fazem seu projeto decolar",
    description: "Drones FPV e estabilizados para eventos, casamentos, esportes e marcas.",
    images: ["/media/videos/hero.webp"],
    locale: "pt_BR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#070708",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`dark ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
