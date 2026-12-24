/** Lado del logotipo ya procesado: sobra para verse nítido en la ficha y en los posts. */
export const LOGO_SIDE = 512;

/** "fill" recorta para llenar el círculo; "fit" lo muestra completo con aire alrededor. */
export type LogoFit = "fill" | "fit";

/** Un logo casi cuadrado suele estar hecho para llenar; uno alargado se cortaría. */
export function suggestLogoFit(width: number, height: number): LogoFit {
  const ratio = width / height;
  return ratio > 0.9 && ratio < 1.1 ? "fill" : "fit";
}

/** Dónde dibujar la imagen dentro del cuadro para que quede centrada. */
export function placeLogo(width: number, height: number, fit: LogoFit, side = LOGO_SIDE) {
  // Completo: su diagonal cabe en el círculo, con un pequeño margen.
  const scale = fit === "fill" ? side / Math.min(width, height) : (side * 0.92) / Math.hypot(width, height);
  const w = width * scale;
  const h = height * scale;
  return { x: (side - w) / 2, y: (side - h) / 2, width: w, height: h };
}
