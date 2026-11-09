/**
 * Estado compartilhado do pré-loading. O Preloader escreve aqui o progresso; o drone 3D lê a cada frame
 * para voar junto, e o topo espera `whenReady` para começar as animações de entrada.
 */
export const preload = {
  /** 0 a 1, o valor mostrado na tela */
  progress: 0,
  /** o modelo 3D já carregou e desenhou o primeiro frame (ou falhou e foi ignorado) */
  droneReady: false,
  /** chegou a 100% e a tela de carregamento está saindo */
  done: false,
  doneAt: 0,
  /** quando o contador chegou a 100% (o drone começa a atravessar a tela nesse momento) */
  fullAt: 0,
};

const waiting: (() => void)[] = [];

export function markReady() {
  if (preload.done) return;
  preload.done = true;
  preload.doneAt = performance.now();
  waiting.splice(0).forEach((cb) => cb());
}

/** Roda `cb` quando o site terminar de carregar (na hora, se já terminou). */
export function whenReady(cb: () => void) {
  if (preload.done) cb();
  else waiting.push(cb);
}
