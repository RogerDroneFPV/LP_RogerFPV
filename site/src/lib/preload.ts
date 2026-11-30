/**
 * Estado compartilhado do pré-loading. O Preloader marca quando termina, e o topo espera
 * `whenReady` para começar as animações de entrada.
 */
export const preload = {
  /** chegou a 100% e a tela de carregamento está saindo */
  done: false,
};

const waiting: (() => void)[] = [];

export function markReady() {
  if (preload.done) return;
  preload.done = true;
  waiting.splice(0).forEach((cb) => cb());
}

/** Roda `cb` quando o site terminar de carregar (na hora, se já terminou). */
export function whenReady(cb: () => void) {
  if (preload.done) cb();
  else waiting.push(cb);
}
