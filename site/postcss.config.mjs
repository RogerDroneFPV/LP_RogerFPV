// Usado só no build com webpack (Hostinger: `npm run build:hostinger`).
// Com Turbopack (dev e Vercel) o Tailwind roda pela regra em next.config.ts.
export default {
  plugins: { "@tailwindcss/postcss": {} },
};
