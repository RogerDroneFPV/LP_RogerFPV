# Roger.FPV — Landing page

Next.js 16 · Tailwind 4 · shadcn/ui (Base UI) · GSAP + ScrollTrigger + SplitText · Lenis · motion (componentes 21st.dev)

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha ADMIN_*, AUTH_SECRET (e SMTP_* para o formulário)
npm run dev
```

- Site: http://localhost:3000
- Painel: http://localhost:3000/<ADMIN_PATH>

## Estrutura

| Onde | O quê |
| --- | --- |
| `src/app/page.tsx` | Monta a página; lê o conteúdo editável a cada visita |
| `src/components/sections/` | Topo, Sobre, Serviços, Portfólio, Galeria, Clientes, Contato/Rodapé |
| `src/components/ui/sticky-scroll-reveal.tsx` | Serviços com scroll (Sticky Scroll Reveal, Aceternity/21st.dev, adaptado) |
| `src/lib/content.ts` | Formato do conteúdo editável + conteúdo padrão |
| `src/lib/storage.ts` | Onde o conteúdo e os uploads ficam (disco local ou S3/R2) |
| `src/app/admin/` + `src/components/admin/` | Painel (login, uploads, salvar) |
| `src/proxy.ts` | Só deixa o painel abrir pelo endereço secreto; `/admin` dá 404 |
| `public/media/` | Vídeos e fotos padrão já otimizados |

## Painel administrador

Endereço: `https://seusite.com.br/<ADMIN_PATH>` — usuário e senha em `ADMIN_USER` / `ADMIN_PASSWORD`.

O Roger pode trocar o vídeo do topo (e a frase), os vídeos do portfólio (título, categoria, ordem, adicionar e
remover), as fotos da galeria, a foto do Sobre, os clientes (nome ou logo) e os depoimentos. Nada vai ao ar até
clicar em **Salvar e publicar**.

- Fotos são redimensionadas para WebP no próprio navegador antes do envio.
- Vídeos geram a capa automaticamente. Se o navegador não conseguir abrir o arquivo (HEVC/H.265, o padrão de
  muitos drones e iPhones), o painel avisa — o ideal é exportar em **MP4 H.264, 1080p, até ~40 MB**.
- Sessão de 7 dias em cookie httpOnly assinado; 5 tentativas erradas bloqueiam o IP por 15 minutos.

## Hospedagem — escolha uma

**A) VPS / hospedagem Node com disco** (Hostinger VPS, Railway com volume, etc.)
Deixe `S3_*` vazio. Conteúdo e uploads ficam em `STORAGE_DIR` — **essa pasta precisa persistir entre deploys e
entrar no backup**.

```bash
npm run build && npm start
```

**B) Vercel (serverless)** — o disco não persiste, então use um bucket S3-compatível.
Recomendado: **Cloudflare R2** (10 GB grátis e sem custo de banda, importante para vídeo).
1. Crie o bucket e ative o acesso público (domínio próprio ou `r2.dev`) → `S3_PUBLIC_URL`.
2. Crie um token de API com leitura/escrita → `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_ENDPOINT`.
3. Configure CORS no bucket permitindo `PUT` e `GET` vindos do domínio do site (o upload vai direto do navegador
   para o bucket).

## Formulário de contato

Envia por SMTP para `CONTACT_TO`. Com Gmail: ative a verificação em 2 etapas, crie uma senha de app em
https://myaccount.google.com/apppasswords e coloque em `SMTP_PASS`. Sem SMTP configurado o formulário mostra uma
mensagem pedindo para chamar no WhatsApp (e nada do que a pessoa digitou se perde).

## Otimizar mídia nova

Os brutos do drone são 4K HEVC de 100–440 MB. Para usar outro vídeo como padrão em `public/media`:

```bash
node scripts/optimize-media.mjs video ../assets/videos/12.mp4 public/media/videos/novo --width 1280 --maxrate 4M
node scripts/optimize-media.mjs video ../assets/videos/12.mp4 public/media/videos/novo-preview --width 640 --crf 30 --maxrate 1.2M --duration 6 --no-poster
node scripts/optimize-media.mjs image ../assets/fotos/foto.jpg public/media/fotos/nova --width 1400
```

Depois aponte o item em `src/lib/content.ts` (ou suba pelo painel).
