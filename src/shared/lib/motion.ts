/** ¿El celular pide menos movimiento? Solo en el navegador; en CSS usa `motion-safe:`. */
export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
