/**
 * Código QR propio y mínimo: texto UTF-8, corrección de errores M (aguanta un 15 % de daño)
 * y versiones 1 a 10, que alcanzan para 213 bytes: de sobra para un enlace.
 */

/** Por versión: bytes de corrección por bloque, número de bloques y centros de los cuadros de alineación. */
const VERSIONS: readonly (readonly [ecc: number, blocks: number, align: readonly number[]])[] = [
  [10, 1, []],
  [16, 1, [6, 18]],
  [26, 1, [6, 22]],
  [18, 2, [6, 26]],
  [24, 2, [6, 30]],
  [16, 4, [6, 34]],
  [18, 4, [6, 22, 38]],
  [22, 4, [6, 24, 42]],
  [22, 5, [6, 26, 46]],
  [26, 5, [6, 28, 50]],
];
const TOTAL_BYTES = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346];

const MASKS: readonly ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** Multiplicación en GF(256) con el polinomio 0x11D. */
function multiply(a: number, b: number): number {
  let result = 0;
  for (let bit = 7; bit >= 0; bit--) {
    result = (result << 1) ^ ((result >>> 7) * 0x11d);
    result ^= ((b >>> bit) & 1) * a;
  }
  return result;
}

/** Bytes de corrección Reed-Solomon de un bloque. */
function correction(data: number[], length: number): number[] {
  const divisor: number[] = [...Array<number>(length - 1).fill(0), 1];
  let root = 1;
  for (let i = 0; i < length; i++) {
    for (let j = 0; j < length; j++) divisor[j] = multiply(divisor[j], root) ^ (divisor[j + 1] ?? 0);
    root = multiply(root, 2);
  }
  const rest = Array<number>(length).fill(0);
  for (const byte of data) {
    const factor = byte ^ rest.shift()!;
    rest.push(0);
    divisor.forEach((d, i) => (rest[i] ^= multiply(d, factor)));
  }
  return rest;
}

/** Datos con encabezado, relleno y corrección, ya intercalados por bloques. */
function codewords(bytes: Uint8Array, version: number): number[] {
  const [ecc, blocks] = VERSIONS[version - 1];
  const total = TOTAL_BYTES[version - 1];
  const capacity = total - ecc * blocks;
  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4);
  push(bytes.length, version < 10 ? 8 : 16);
  bytes.forEach((b) => push(b, 8));
  push(0, Math.min(4, capacity * 8 - bits.length));
  push(0, (8 - (bits.length % 8)) % 8);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);

  // Los primeros bloques llevan un byte menos cuando no se reparten parejo.
  const short = blocks - (capacity % blocks);
  const size = Math.floor(capacity / blocks);
  let start = 0;
  const parts = Array.from({ length: blocks }, (_, i) => {
    const block = data.slice(start, (start += size + (i < short ? 0 : 1)));
    return { block, ecc: correction(block, ecc) };
  });
  const result: number[] = [];
  for (let i = 0; i <= size; i++) for (const p of parts) if (i < p.block.length) result.push(p.block[i]);
  for (let i = 0; i < ecc; i++) for (const p of parts) result.push(p.ecc[i]);
  return result;
}

/** Entre más bajo, más fácil de leer: castiga rayas largas y manchas de un solo color. */
function penalty(grid: boolean[][]): number {
  const size = grid.length;
  let score = 0;
  for (let a = 0; a < size; a++) {
    for (const at of [(b: number) => grid[a][b], (b: number) => grid[b][a]]) {
      let run = 1;
      for (let b = 1; b <= size; b++) {
        if (b < size && at(b) === at(b - 1)) run++;
        else {
          if (run >= 5) score += run - 2;
          run = 1;
        }
      }
    }
  }
  for (let y = 1; y < size; y++) {
    for (let x = 1; x < size; x++) {
      const c = grid[y][x];
      if (c === grid[y - 1][x] && c === grid[y][x - 1] && c === grid[y - 1][x - 1]) score += 3;
    }
  }
  return score;
}

/** Cuadrícula del QR (`true` = módulo oscuro), sin el margen blanco: al dibujarlo deja 4 módulos por lado. */
export function qrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const index = VERSIONS.findIndex(([ecc, blocks], i) => bytes.length + (i < 9 ? 2 : 3) <= TOTAL_BYTES[i] - ecc * blocks);
  if (index < 0) throw new Error("El texto es demasiado largo para un QR");
  const version = index + 1;
  const size = version * 4 + 17;
  const align = VERSIONS[index][2];
  const grid = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const fixed = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const set = (x: number, y: number, dark: boolean) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    grid[y][x] = dark;
    fixed[y][x] = true;
  };

  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, ring !== 2 && ring !== 4);
      }
    }
  }
  const last = align.length - 1;
  align.forEach((cx, i) =>
    align.forEach((cy, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }),
  );

  const drawFormat = (mask: number) => {
    // Nivel M = 00, así que el formato es solo el número de máscara.
    let rest = mask;
    for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
    const bits = ((mask << 10) | rest) ^ 0x5412;
    const bit = (i: number) => ((bits >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  drawFormat(0);
  if (version >= 7) {
    let rest = version;
    for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
    const bits = (version << 12) | rest;
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, dark);
      set(b, a, dark);
    }
  }

  // Los datos suben y bajan en columnas de dos módulos, de derecha a izquierda.
  const data = codewords(bytes, version);
  let n = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const y = ((right + 1) & 2) === 0 ? size - 1 - step : step;
      for (const x of [right, right - 1]) {
        if (fixed[y][x]) continue;
        grid[y][x] = n < data.length * 8 && ((data[n >>> 3] >>> (7 - (n & 7))) & 1) === 1;
        n++;
      }
    }
  }

  const masked = MASKS.map((mask, i) => {
    drawFormat(i);
    return grid.map((row, y) => row.map((dark, x) => (fixed[y][x] ? dark : dark !== mask(x, y))));
  });
  return masked.reduce((best, m) => (penalty(m) < penalty(best) ? m : best));
}
