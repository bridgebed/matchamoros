import { fitText, type FitOptions } from "../../domain/fit-text";
import type { Extrude, Lettering } from "./theme";

type Ctx = CanvasRenderingContext2D;

/**
 * `font` para el canvas. next/font deja el nombre de sus familias en una variable de CSS y el canvas necesita el real.
 * Solo se toma la primera: la de respaldo apunta a Arial y donde no existe (Android) cargarla falla.
 */
export function fontString(lettering: Lettering, size: number): string {
  const variable = /^var\((.+)\)$/.exec(lettering.family)?.[1];
  const family = variable ? getComputedStyle(document.documentElement).getPropertyValue(variable).split(",")[0].trim() : lettering.family;
  return `${lettering.weight} ${size}px ${family || "serif"}`;
}

export function setFont(ctx: Ctx, lettering: Lettering, size: number) {
  ctx.font = `${fontString(lettering, size)}, sans-serif`;
  // Safari viejo no los tiene: la letra solo queda un poco más abierta.
  ctx.letterSpacing = `${(lettering.tracking ?? 0) * size}px`;
  ctx.wordSpacing = `${(lettering.wordGap ?? 0) * size}px`;
}

export interface TextOptions extends FitOptions {
  color: string;
  align?: "left" | "center";
  extrude?: Extrude[];
}

export interface TextBlock {
  height: number;
  /** Ancho del renglón más largo. */
  width: number;
  /** `x` y `y` son la esquina superior izquierda de la caja de ancho `width`. */
  draw(x: number, y: number): void;
}

/** Acomoda un texto en su caja (encogiendo la letra si hace falta) y lo deja listo para dibujar. */
export function textBlock(ctx: Ctx, text: string, lettering: Lettering, options: TextOptions): TextBlock {
  const { size, lines } = fitText(text, options, (line, s) => {
    setFont(ctx, lettering, s);
    return ctx.measureText(line).width;
  });
  const step = size * lettering.lineHeight;
  setFont(ctx, lettering, size);
  return {
    height: step * lines.length,
    width: Math.max(0, ...lines.map((line) => ctx.measureText(line).width)),
    draw(x, y) {
      setFont(ctx, lettering, size);
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = options.align ?? "left";
      const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText("Ág");
      const left = options.align === "center" ? x + options.width / 2 : x;
      const each = (color: string, shift: number) => {
        ctx.fillStyle = color;
        lines.forEach((line, i) => ctx.fillText(line, left + shift, y + i * step + (step - up - down) / 2 + up + shift));
      };
      // De la capa más lejana a la más cercana.
      for (const layer of [...(options.extrude ?? [])].sort((a, b) => b.to - a.to)) {
        for (let shift = layer.to; shift >= layer.from; shift--) each(layer.color, shift);
      }
      each(options.color, 0);
      ctx.textAlign = "left";
    },
  };
}

/** Apila bloques con separaciones y devuelve la altura total. */
export const stackHeight = (blocks: (TextBlock | number)[]) =>
  blocks.reduce<number>((sum, b) => sum + (typeof b === "number" ? b : b.height), 0);

export function drawStack(blocks: (TextBlock | number)[], x: number, y: number): number {
  let top = y;
  for (const b of blocks) {
    if (typeof b === "number") top += b;
    else {
      b.draw(x, top);
      top += b.height;
    }
  }
  return top;
}
