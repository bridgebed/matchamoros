import { prefersReducedMotion } from "./motion";

/** De qué lado entra la pantalla nueva. */
export type Slide = "next" | "prev";

/** Cuánto se detiene la pantalla a esperar la siguiente; si tarda más, aparece fundida cuando llegue. */
const MAX_WAIT_MS = 300;
const MAX_LATE_WAIT_MS = 10_000;

let running = false;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitUntil(isReady: () => boolean, maxMs: number) {
  const deadline = performance.now() + maxMs;
  // Con la pantalla en pausa no corre `requestAnimationFrame`: se revisa con un temporizador.
  while (!isReady()) {
    if (performance.now() >= deadline) return false;
    await wait(10);
  }
  return true;
}

/** Next guarda ocultas las páginas anteriores: solo cuenta lo que se ve. */
export function findVisible(selector: string): HTMLElement | null {
  return [...document.querySelectorAll<HTMLElement>(selector)].find((el) => el.getClientRects().length > 0) ?? null;
}

export const canTransition = () => !running && "startViewTransition" in document && !prefersReducedMotion();

/** Va a otra pantalla, que entra deslizándose. Si no se puede animar, solo navega. */
export function slideTo(slide: Slide, navigate: () => void) {
  if (canTransition()) transitionTo(navigate, { slide });
  else navigate();
}

/**
 * Cambia de pantalla con la animación del navegador (los estilos van en globals.css).
 * `isReady` es para esperar algo de la otra pantalla además de que haya abierto.
 * Llámala solo si `canTransition()`. Se hace a mano, y no con <ViewTransition> de React,
 * porque React no anima el Atrás.
 */
export function transitionTo(
  navigate: () => void,
  { slide, isReady = () => true, onFinish }: { slide?: Slide; isReady?: () => boolean; onFinish?: () => void } = {},
) {
  running = true;
  const root = document.documentElement;
  if (slide) root.dataset.slide = slide;
  const { href } = window.location;
  // La dirección cambia junto con la pantalla, también si el servidor manda a otra (p. ej. a entrar).
  const hasMoved = () => window.location.href !== href;
  const transition = document.startViewTransition(async () => {
    navigate();
    await waitUntil(() => hasMoved() && isReady(), MAX_WAIT_MS);
    if (hasMoved()) return;
    // Todavía es la pantalla anterior: no se anima ella, sino la nueva cuando llegue.
    transition.skipTransition();
    void waitUntil(hasMoved, MAX_LATE_WAIT_MS).then((moved) => {
      if (moved) findVisible("main")?.animate({ opacity: [0, 1] }, { duration: 250, easing: "ease-out" });
    });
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
