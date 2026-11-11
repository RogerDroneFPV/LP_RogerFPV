"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";
import { preload, whenReady } from "@/lib/preload";

/**
 * Drone 3D que voa pela página conforme o scroll:
 * topo → some na seção Sobre → passa pelo título do portfólio → pousa no meio do rodapé.
 * Um único canvas fixo, sem cliques. O three.js só carrega no navegador, depois da página.
 * Os pontos de parada são elementos com `data-drone-slot` (portfolio, footer).
 */

/** x, y: posição na tela (0 a 1). size: diâmetro do drone em px. Rotações em radianos. o: opacidade. */
type Key = { at: number; x: number; y: number; size: number; rx: number; ry: number; rz: number; o: number };

const MODEL = "/media/3d/drone.glb";

function docCenter(el: Element) {
  const r = el.getBoundingClientRect();
  return { x: (r.left + r.width / 2) / window.innerWidth, y: r.top + r.height / 2 + window.scrollY, w: r.width, h: r.height };
}

function buildPath(): Key[] {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const mobile = vw < 768;
  const max = document.documentElement.scrollHeight - vh;
  const keys: Key[] = [];
  const at = (k: Key) => keys.push(k);

  // 1) topo → Sobre
  const hero = document.getElementById("hero");
  const about = document.getElementById("sobre");
  const heroH = hero?.offsetHeight ?? vh;
  const aboutTop = about ? docCenter(about).y - about.getBoundingClientRect().height / 2 : heroH;
  // no topo o drone ocupa o espaço reservado à direita do texto (no celular, acima dele)
  const hSlot = document.querySelector('[data-drone-slot="hero"]');
  const h = hSlot ? docCenter(hSlot) : { x: mobile ? 0.5 : 0.74, y: vh * 0.5, w: vw * 0.4, h: vh * 0.5 };
  const hy = h.y / vh;
  // em telas médias (tablet deitado, notebook pequeno) a coluna é estreita: o drone encolhe para não encostar no título
  const heroSize = mobile ? Math.min(h.w * 0.95, h.h * 1.7) : Math.min(h.w * (vw < 1280 ? 0.78 : 0.95), h.h * 1.5, 880);
  const big = mobile ? vw * 0.62 : Math.min(vw * 0.3, 540);

  if (mobile) {
    at({ at: 0, x: h.x, y: hy, size: heroSize, rx: 0.5, ry: -0.5, rz: 0.06, o: 1 });
    // no celular ele sai pela direita antes de a foto do Roger subir, para não passar na frente do rosto
    at({ at: heroH * 0.3, x: 0.7, y: Math.min(hy, 0.3), size: big * 0.75, rx: 0.3, ry: 0.4, rz: -0.18, o: 1 });
    at({ at: heroH * 0.55, x: 1.25, y: 0.12, size: big * 0.45, rx: 0.1, ry: 1.6, rz: -0.45, o: 0 });
  } else {
    at({ at: 0, x: h.x, y: hy, size: heroSize, rx: 0.5, ry: -0.6, rz: 0.08, o: 1 });
    // ao rolar ele inclina, gira e encolhe, como se mergulhasse para a próxima dobra
    at({ at: heroH * 0.3, x: h.x - 0.02, y: hy + 0.04, size: heroSize * 0.9, rx: 0.75, ry: -0.15, rz: -0.12, o: 1 });
    at({ at: heroH * 0.65, x: 0.48, y: 0.34, size: big * 0.95, rx: 0.32, ry: 0.4, rz: -0.22, o: 1 });
    // na seção Sobre ele cruza a parte de baixo da foto (abaixo do rosto do Roger), longe do texto
    const photo = document.querySelector("#sobre img");
    const px = photo ? docCenter(photo).x : 0.26;
    at({ at: aboutTop - vh * 0.1, x: px, y: 0.8, size: big * 0.75, rx: 0.25, ry: 0.8, rz: -0.25, o: 1 });
    at({ at: aboutTop + vh * 0.25, x: px - 0.06, y: 0.78, size: big * 0.6, rx: 0.15, ry: 1.5, rz: -0.32, o: 1 });
    at({ at: aboutTop + vh * 0.6, x: -0.15, y: 0.7, size: big * 0.4, rx: 0.05, ry: 2.2, rz: -0.5, o: 0 });
  }

  // 2) portfólio: passa pelo título "Projetos em movimento.", estaciona sobre a lateral direita dos vídeos
  // enquanto a seção está na tela (o canvas não pega cliques, os vídeos continuam clicáveis) e sai pela
  // direita quando a galeria de bastidores começa a entrar
  const pSlot = document.querySelector('[data-drone-slot="portfolio"]');
  const pHead = document.querySelector("#portfolio h2, #portfolio [data-portfolio-head]");
  const pRef = pSlot && pSlot.getBoundingClientRect().width > 0 ? pSlot : pHead;
  const grid = document.querySelector("#portfolio .grid");
  const gallery = document.getElementById("galeria");
  if (pRef) {
    const p = docCenter(pRef);
    const px = pRef === pSlot ? p.x : 0.78;
    const s = mobile ? vw * 0.42 : Math.min(vw * 0.2, 340);
    const gridRight = grid ? grid.getBoundingClientRect().right / vw : 0.9;
    // no celular fica pequeno no canto de cima, logo abaixo do menu, longe dos botões de play dos cards
    const dock = { x: mobile ? 0.84 : gridRight - 0.045, y: mobile ? 0.18 : 0.56, size: mobile ? vw * 0.3 : Math.min(vw * 0.19, 360) };
    const leave = gallery ? docCenter(gallery).y - gallery.getBoundingClientRect().height / 2 : p.y + vh * 2;
    at({ at: p.y - vh * 1.0, x: 1.2, y: 0.95, size: s * 0.7, rx: 0.6, ry: -1.4, rz: 0.5, o: 0 });
    at({ at: p.y - vh * 0.82, x: 0.95, y: 0.72, size: s * 0.85, rx: 0.45, ry: -0.9, rz: 0.35, o: 1 });
    at({ at: p.y - vh * 0.5, x: px, y: 0.5, size: s, rx: 0.3, ry: 0.1, rz: -0.05, o: 1 });
    at({ at: p.y - vh * 0.15, ...dock, rx: 0.42, ry: -0.55, rz: 0.06, o: 1 });
    at({ at: Math.max(p.y, leave - vh * 1.0), ...dock, rx: 0.4, ry: -0.35, rz: 0.03, o: 1 });
    at({ at: Math.max(p.y + 2, leave - vh * 0.5), x: 1.25, y: 0.32, size: dock.size * 0.8, rx: 0.2, ry: 0.6, rz: -0.4, o: 0 });
  }

  // 3) pousa no meio do rodapé e acompanha até o fim da página
  const fSlot = document.querySelector('[data-drone-slot="footer"]');
  if (fSlot) {
    const f = docCenter(fSlot);
    const s = Math.min(f.w * 0.9, f.h * 1.35, mobile ? vw * 0.6 : 420);
    const land = Math.min(max, f.y - vh * 0.5);
    // sobe junto com o próprio espaço vazio, então nunca passa por cima dos textos do rodapé
    const slotY = (scroll: number) => (f.y - scroll) / vh;
    at({ at: land - vh * 0.7, x: f.x + 0.04, y: slotY(land - vh * 0.7) + 0.25, size: s * 0.6, rx: 0.9, ry: -1.8, rz: 0.3, o: 0 });
    at({ at: land - vh * 0.35, x: f.x, y: slotY(land - vh * 0.35) + 0.06, size: s * 0.85, rx: 0.6, ry: -0.9, rz: 0.12, o: 1 });
    at({ at: land, x: f.x, y: (f.y - land) / vh, size: s, rx: 0.42, ry: -0.35, rz: 0.04, o: 1 });
    if (max > land) at({ at: max, x: f.x, y: (f.y - max) / vh, size: s, rx: 0.42, ry: -0.2, rz: 0.04, o: 1 });
  }

  keys.sort((a, b) => a.at - b.at);
  return keys.filter((k, i) => i === 0 || k.at > keys[i - 1].at + 1);
}

type Three = typeof import("./three-lite");

/**
 * Neon na ponta de cada hélice. O anel é filho do disco da hélice, então fica exatamente no plano dela
 * e gira junto, na mesma velocidade: um rastro de luz (arcos que vão apagando) sobre um círculo fraco,
 * com brilho somado (additive) para parecer neon sem pós-processamento.
 * Retorna os discos das hélices, que passam a ser girados pelo código (não pela animação do arquivo).
 */
function addPropRings(THREE: Three, model: InstanceType<Three["Object3D"]>) {
  const ACID = new THREE.Color("#c6ff1f");
  const props: InstanceType<Three["Mesh"]>[] = [];
  model.traverse((o) => {
    if (o instanceof THREE.Mesh && (o.material as { name?: string }).name === "Material.005") props.push(o);
  });
  // Todos os arcos de uma hélice viram UMA peça só. O brilho de cada arco vai na transparência de cada
  // vértice, então o visual é o mesmo de antes,
  // mas a placa de vídeo desenha 4 objetos por quadro em vez de 100.
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const tinted = (geo: InstanceType<Three["TorusGeometry"]>, intensity: number, angle: number) => {
    const n = geo.attributes.position.count;
    // cor + transparência por vértice (4 valores): a transparência é a força do brilho daquele arco
    const colors = new Float32Array(n * 4);
    for (let v = 0; v < n; v++) colors.set([ACID.r, ACID.g, ACID.b, intensity], v * 4);
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 4));
    if (angle) geo.rotateZ(angle);
    return geo;
  };

  for (const prop of props) {
    // o disco é um círculo de raio 1 no plano XY local, centrado na origem
    prop.geometry.computeBoundingBox();
    const bb = prop.geometry.boundingBox!;
    const r = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y) / 2;
    const c = bb.getCenter(new THREE.Vector3());
    const SEG = 0.34;
    const parts: InstanceType<Three["TorusGeometry"]>[] = [];
    for (let i = 0; i < 12; i++) {
      const op = Math.pow(0.74, i);
      parts.push(tinted(new THREE.TorusGeometry(r, r * 0.026, 6, 12, SEG), op, -i * SEG));
      parts.push(tinted(new THREE.TorusGeometry(r, r * 0.085, 6, 12, SEG), op * 0.25, -i * SEG));
    }
    parts.push(tinted(new THREE.TorusGeometry(r, r * 0.01, 6, 96), 0.25, 0));
    const merged = THREE.mergeGeometries(parts);
    parts.forEach((g) => g.dispose());
    merged.translate(c.x, c.y, c.z);
    prop.add(new THREE.Mesh(merged, material));
  }
  return props;
}

const ease = (t: number) => t * t * (3 - 2 * t);
const FIELDS = ["x", "y", "size", "rx", "ry", "rz", "o"] as const;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Câmera em z = 10: o drone vai até além dela e some de verdade, sem fade. */
const CAMERA_Z = 10;

/** Duração da passagem pela câmera, contada a partir do 100% (o Preloader espera esse tempo). */
const FLY_MS = 1150;

/**
 * Voo durante o pré-loading. Com ry = PI o nariz (a câmera do drone) aponta para quem está olhando.
 * Até 60% ele entra pelo canto superior direito e vira de frente, depois paira em cima da logo.
 * Ao chegar em 100% ele avança em profundidade (z) na direção da câmera e passa por ela,
 * como se saísse da tela por cima de quem vê. Essa parte tem tempo próprio para dar para ver.
 */
function preloadKey(p: number, vw: number, vh: number): Key & { z: number } {
  const arrive = ease(Math.min(1, p / 0.6));
  const fly = preload.fullAt ? Math.min(1, (performance.now() - preload.fullAt) / FLY_MS) : 0;
  const zoom = Math.pow(fly, 1.8); // começa devagar e acelera, como quem passa rente à câmera
  const base = Math.min(vw, vh);
  return {
    at: 0,
    x: mix(1.1, 0.5, arrive),
    y: mix(mix(-0.1, 0.28, arrive), 0.44, ease(fly)),
    size: mix(base * 0.1, base * 0.34, arrive),
    rx: mix(mix(0.7, 0.32, arrive), 0.16, ease(fly)),
    ry: mix(Math.PI - 1.1, Math.PI - 0.22, arrive) + 0.22 * ease(fly),
    rz: mix(0.45, 0.04, arrive),
    o: 1,
    z: zoom * (CAMERA_Z + 1.5),
  };
}

function sample(keys: Key[], y: number): Key {
  if (y <= keys[0].at) return keys[0];
  const last = keys[keys.length - 1];
  if (y >= last.at) return last;
  let i = 0;
  while (keys[i + 1].at < y) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const t = ease((y - a.at) / (b.at - a.at));
  const out = { ...a, at: y };
  for (const f of FIELDS) out[f] = a[f] + (b[f] - a[f]) * t;
  return out;
}

export function DroneFlight() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      try {
        await start();
      } catch {
        // sem WebGL (ou falha ao carregar): o site segue sem o drone
      } finally {
        preload.droneReady = true;
      }
    })();

    async function start() {
      if (!canvas) return;
      const THREE = await import("./three-lite");
      const { GLTFLoader } = THREE;
      if (disposed) return;

      const reduced = prefersReducedMotion();
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
      // teto de resolução: acima disso o ganho visual é mínimo e o custo de GPU cresce ao quadrado
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const scene = new THREE.Scene();
      // só luzes simples: um mapa de ambiente (PMREM) travava o celular por segundos ao abrir
      scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1c18, 1.6));
      const key = new THREE.DirectionalLight(0xffffff, 3);
      key.position.set(4, 6, 5);
      const rim = new THREE.DirectionalLight(0xc6ff1f, 2);
      rim.position.set(-5, 2, -4);
      scene.add(key, rim);

      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.set(0, 0, 10);
      const visH = 2 * 10 * Math.tan(THREE.MathUtils.degToRad(15));

      const gltf = await new GLTFLoader().loadAsync(MODEL);
      if (disposed) return;
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());
      const dims = box.getSize(new THREE.Vector3());
      const diameter = Math.max(dims.x, dims.y, dims.z);
      model.position.sub(center);
      model.updateMatrixWorld(true);

      const props = addPropRings(THREE, model);
      const pivot = new THREE.Group(); // rotações do voo
      const holder = new THREE.Group(); // posição e escala
      pivot.add(model);
      holder.add(pivot);
      scene.add(holder);

      // hélices giradas aqui (rad/s), alternando o sentido como num drone real
      const PROP_SPEED = reduced ? 3 : 34;

      let keys = buildPath();
      let vw = 0;
      let vh = 0;
      const resize = () => {
        vw = window.innerWidth;
        vh = window.innerHeight;
        renderer.setSize(vw, vh, false);
        camera.aspect = vw / vh;
        camera.updateProjectionMatrix();
      };
      const rebuild = () => {
        keys = buildPath();
      };
      resize();
      ScrollTrigger.addEventListener("refresh", rebuild);
      window.addEventListener("resize", resize);

      const pointer = { x: 0, y: 0 };
      const onMove = (e: PointerEvent) => {
        pointer.x = e.clientX / vw - 0.5;
        pointer.y = e.clientY / vh - 0.5;
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      // quando o carregamento termina, recalcula o caminho (a página já tem a altura final)
      whenReady(() => requestAnimationFrame(rebuild));

      const cur = { ...(preload.done ? sample(keys, window.scrollY) : preloadKey(preload.progress, vw, vh)), o: 0 };
      let returned = preload.done;
      const tilt = { x: 0, y: 0 };
      let curZ = 0;
      let lastZ = "?";
      let lastOp = "?";
      const clock = new THREE.Clock();
      let raf = 0;

      const frame = () => {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.elapsedTime;
        // durante o pré-loading o drone fica acima da tela de carregamento; depois volta para baixo do menu
        const since = preload.done ? (performance.now() - preload.doneAt) / 1000 : 0;
        const z = !preload.done || since < 1.3 ? "65" : "";
        if (z !== lastZ) canvas.style.zIndex = lastZ = z;
        const target = preload.done ? sample(keys, window.scrollY) : preloadKey(preload.progress, vw, vh);
        if (preload.done && !returned) {
          // depois de atravessar a tela ele volta entrando pela direita, já na altura do lugar dele no topo
          returned = true;
          Object.assign(cur, target, { x: 1.35, y: target.y + 0.06, ry: target.ry - 0.9, rz: target.rz + 0.3, o: 1 });
          curZ = 0;
        }
        // na saída do 100% ele desliza mais devagar até o lugar dele no topo
        const k = 1 - Math.exp(-dt * (!preload.done ? 9 : since < 1.8 ? 2.8 : 7));
        for (const f of FIELDS) cur[f] += (target[f] - cur[f]) * k;
        tilt.x += (pointer.y * 0.25 - tilt.x) * k;
        tilt.y += (pointer.x * 0.35 - tilt.y) * k;

        const op = cur.o.toFixed(2);
        if (op !== lastOp) canvas.style.opacity = lastOp = op;
        if (cur.o < 0.01) return; // invisível: não gasta GPU

        const bob = reduced ? 0 : Math.sin(t * 1.6) * 0.012;
        const visW = visH * camera.aspect;
        // profundidade: só no pré-loading; depois de passar pela câmera fica escondido até voltar pela direita
        const targetZ = preload.done ? 0 : (target as Key & { z?: number }).z ?? 0;
        // sem suavização: a passagem já tem a própria curva de tempo
        curZ = preload.done ? 0 : targetZ;
        holder.visible = curZ < CAMERA_Z - 0.05;
        holder.position.set((cur.x - 0.5) * visW, (0.5 - cur.y - bob) * visH, curZ);
        holder.scale.setScalar((cur.size / vh) * visH / diameter);
        pivot.rotation.set(
          cur.rx + tilt.x,
          cur.ry + tilt.y,
          cur.rz + (reduced ? 0 : Math.sin(t * 1.1) * 0.035),
        );
        props.forEach((p, i) => (p.rotation.z += dt * PROP_SPEED * (i === 1 || i === 2 ? -1 : 1)));
        renderer.render(scene, camera);
      };

      cleanup = () => {
        cancelAnimationFrame(raf);
        ScrollTrigger.removeEventListener("refresh", rebuild);
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", onMove);
        scene.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.geometry.dispose();
            (o.material as InstanceType<typeof THREE.Material>).dispose();
          }
        });
        renderer.dispose();
      };
      // compila os shaders sem travar a página (quando o navegador permite) antes do primeiro frame
      await renderer.compileAsync(scene, camera).catch(() => {});
      if (disposed) return;
      frame();
    }

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-40 h-full w-full opacity-0"
    />
  );
}
