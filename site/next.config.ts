import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // não anuncia a tecnologia do servidor
  poweredByHeader: false,
  partialPrefetching: true,
  // Hospedagem compartilhada (Hostinger) limita quantos processos rodam ao mesmo tempo:
  // lá o build usa poucos workers (NEXT_BUILD_CPUS, definido em `npm run build:hostinger`).
  experimental: {
    cpus: Number(process.env.NEXT_BUILD_CPUS) || undefined,
  },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        // cabeçalhos de segurança em todas as páginas
        source: "/:path*",
        headers: [
          // ninguém consegue colocar o site (nem o painel) dentro de um iframe para enganar cliques
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
          // o navegador respeita o tipo do arquivo informado, sem tentar adivinhar
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          // sempre HTTPS (só tem efeito quando o site já está em HTTPS)
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
      {
        // vídeos e fotos padrão quase nunca mudam; quando mudam, é pelo painel (com outro nome de arquivo)
        source: "/media/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=604800" }],
      },
    ];
  },
};

export default nextConfig;
