/** Mide el ancho de un renglón a cierto tamaño de letra. Lo da el canvas; en pruebas, una regla simple. */
export type Measure = (text: string, size: number) => number;

export interface FitOptions {
  width: number;
  size: number;
  minSize?: number;
  maxLines?: number;
  /** Reparte las palabras en renglones parejos, para que un título no deje una palabra sola abajo. */
  balance?: boolean;
}

export interface FittedText {
  size: number;
  lines: string[];
}

/** Parte el texto en renglones que caben en `width`. Respeta los saltos de línea. */
export function wrapText(text: string, width: number, measure: (line: string) => number): string[] {
  return text.split("\n").flatMap((paragraph) => {
    const lines: string[] = [];
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && measure(next) > width) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    return line ? [...lines, line] : lines;
  });
}

/** El mismo número de renglones en el menor ancho posible. */
function balanceLines(text: string, lines: string[], width: number, measure: (line: string) => number): string[] {
  let best = lines;
  for (let w = width * 0.95; w > width * 0.4; w -= width * 0.05) {
    const next = wrapText(text, w, measure);
    if (next.length > lines.length || next.some((line) => measure(line) > w)) break;
    best = next;
  }
  return best;
}

/** El tamaño más grande con el que el texto cabe en el ancho y los renglones dados. Si ni al mínimo cabe, lo corta con "…". */
export function fitText(text: string, options: FitOptions, measure: Measure): FittedText {
  const { width, size, maxLines = Infinity, minSize = Math.round(size * 0.5) } = options;
  for (let s = size; ; s = Math.max(minSize, s - 2)) {
    const lines = wrapText(text, width, (line) => measure(line, s));
    if (lines.length <= maxLines && lines.every((line) => measure(line, s) <= width)) {
      return { size: s, lines: options.balance ? balanceLines(text, lines, width, (line) => measure(line, s)) : lines };
    }
    if (s > minSize) continue;

    const kept = lines.slice(0, maxLines);
    return {
      size: s,
      lines: kept.map((line, i) => {
        const cut = i === kept.length - 1 && lines.length > kept.length;
        if (!cut && measure(line, s) <= width) return line;
        let short = line;
        while (short && measure(`${short}…`, s) > width) short = short.slice(0, -1);
        return `${short.trimEnd()}…`;
      }),
    };
  }
}
