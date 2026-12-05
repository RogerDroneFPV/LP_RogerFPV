// Usado no build de produção (`npm run build`, com webpack: o Turbopack quebra na hospedagem
// compartilhada da Hostinger). No `npm run dev` (Turbopack) o Tailwind roda pela regra em next.config.ts.
export default {
  plugins: { "@tailwindcss/postcss": {} },
};
