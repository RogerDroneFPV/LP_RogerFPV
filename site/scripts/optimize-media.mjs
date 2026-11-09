#!/usr/bin/env node
/**
 * Otimiza vídeos e fotos brutos (4K HEVC do drone, JPGs de 7MB) para a web.
 *
 *   node scripts/optimize-media.mjs video <entrada.mp4> <saida-sem-extensao> [--width 1440] [--crf 27]
 *                                   [--maxrate 5M] [--start 0] [--duration 8] [--no-poster]
 *     -> <saida>.mp4 (H.264, 30fps, sem áudio, faststart) + <saida>.webp (poster)
 *
 *   node scripts/optimize-media.mjs image <entrada.jpg> <saida-sem-extensao> [--width 1600]
 *     -> <saida>.webp
 */
import { spawn } from "node:child_process";
import { mkdirSync, unlinkSync } from "node:fs";
import { dirname } from "node:path";
import ffmpegPath from "ffmpeg-static";
import sharp from "sharp";

const [, , kind, input, outBase, ...rest] = process.argv;
const flags = Object.fromEntries(
  rest.reduce((acc, v, i, arr) => {
    if (!v.startsWith("--")) return acc;
    const next = arr[i + 1];
    return [...acc, [v.slice(2), next && !next.startsWith("--") ? next : true]];
  }, []),
);

function ffmpeg(args) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegPath, ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" });
    p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg saiu com código ${code}`))));
  });
}

if (!kind || !input || !outBase) {
  console.error("uso: optimize-media.mjs <video|image> <entrada> <saida-sem-extensao> [--width N] [--crf N]");
  process.exit(1);
}
mkdirSync(dirname(outBase), { recursive: true });

if (kind === "video") {
  const width = Number(flags.width ?? 1440);
  const crf = String(flags.crf ?? 27);
  const maxrate = String(flags.maxrate ?? "5M");
  const trim = [
    ...(flags.start ? ["-ss", String(flags.start)] : []),
    ...(flags.duration ? ["-t", String(flags.duration)] : []),
  ];
  await ffmpeg([
    ...trim, "-i", input,
    "-vf", `scale=${width}:-2:flags=lanczos,fps=30`,
    "-c:v", "libx264", "-preset", "slow", "-crf", crf,
    "-maxrate", maxrate, "-bufsize", `${parseFloat(maxrate) * 2}M`,
    "-pix_fmt", "yuv420p", "-profile:v", "high",
    "-movflags", "+faststart", "-an",
    `${outBase}.mp4`,
  ]);
  if (!flags["no-poster"]) {
    const jpg = `${outBase}.poster.jpg`;
    await ffmpeg(["-ss", "1", "-i", `${outBase}.mp4`, "-frames:v", "1", "-q:v", "2", jpg]);
    await sharp(jpg).webp({ quality: 72 }).toFile(`${outBase}.webp`);
    unlinkSync(jpg);
  }
  console.log(`ok ${outBase}.mp4`);
} else if (kind === "image") {
  const width = Number(flags.width ?? 1600);
  await sharp(input).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${outBase}.webp`);
  console.log(`ok ${outBase}.webp`);
} else {
  console.error(`tipo desconhecido: ${kind}`);
  process.exit(1);
}
