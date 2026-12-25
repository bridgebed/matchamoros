/** Cuadrícula de un mes "AAAA-MM", de lunes a domingo; `null` son los huecos del principio. */
export function monthGrid(month: string): (string | null)[] {
  const [year, m] = month.split("-").map(Number);
  const first = (new Date(Date.UTC(year, m - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return [...Array<null>(first).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
}

/** "2026-12" y -1 → "2026-11" */
export function shiftMonth(month: string, step: number): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + step, 1)).toISOString().slice(0, 7);
}
