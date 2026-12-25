import { prefersReducedMotion } from "./motion";

/** Cuánto se espera a que la otra pantalla esté lista; si tarda más, se cambia sin animar esa parte. */
const MAX_WAIT_MS = 300;

let running = false;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Next guarda ocultas las páginas anteriores: solo cuenta lo que se ve. */
export function findVisible(selector: string): HTMLElement | null {
  return [...document.querySelectorAll<HTMLElement>(selector)].find((el) => el.getClientRects().length > 0) ?? null;
}

export const canTransition = () => !running && "startViewTransition" in document && !prefersReducedMotion();

/**
 * Cambia de pantalla con la animación del navegador (los estilos van en globals.css).
 * `isReady` dice cuándo ya se ve la otra pantalla. Llámala solo si `canTransition()`.
 * Se hace a mano, y no con <ViewTransition> de React, porque React no anima el Atrás.
 */
export function transitionTo(
  navigate: () => void,
  isReady: () => boolean,
  { slide, onFinish }: { /** De qué lado entra lo nuevo; sin esto, se funde. */ slide?: "next" | "prev"; onFinish?: () => void } = {},
) {
  running = true;
  const root = document.documentElement;
  if (slide) root.dataset.slide = slide;
  const transition = document.startViewTransition(async () => {
    navigate();
    const deadline = performance.now() + MAX_WAIT_MS;
    // Con la pantalla en pausa no corre `requestAnimationFrame`: se revisa con un temporizador.
    while (!isReady() && performance.now() < deadline) await wait(10);
  });
  // Si el navegador la cancela (p. ej. la app pasó a segundo plano), la página ya cambió igual.
  transition.ready.catch(() => undefined);

  // Mientras dura, el navegador no entrega los toques a los botones: se corta la animación y se repite el toque.
  let missed: { x: number; y: number } | null = null;
  function catchTap(e: MouseEvent) {
    if (e.target !== root) return;
    missed = { x: e.clientX, y: e.clientY };
    transition.skipTransition();
  }
  document.addEventListener("click", catchTap);

  transition.finished
    .catch(() => undefined)
    .finally(() => {
      running = false;
      document.removeEventListener("click", catchTap);
      delete root.dataset.slide;
      onFinish?.();
      if (missed) document.elementFromPoint(missed.x, missed.y)?.closest<HTMLElement>("a, button")?.click();
    });
}
