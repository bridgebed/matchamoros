/** Lo que las insignias y el pasaporte cuentan de las visitas. Dominio puro. */
import { daysBetween, toLocalInputValue, weekdayOf } from "@/shared/lib/datetime";

/** Lo que una insignia necesita saber de una visita. */
export interface BadgeVisit {
  id: string;
  cafeId: string;
  cafeName: string;
  visitedAt: string;
  companions: string | null;
  notes: string | null;
  hasPhoto: boolean;
  tastings: { name: string }[];
}

/** Con su día y hora locales ya calculados: convertirlos es lento y cada regla los usa. */
export interface DatedVisit extends BadgeVisit {
  /** "AAAA-MM-DD" */
  day: string;
  hour: number;
  weekday: number;
}

export function dateVisit(visit: BadgeVisit, timeZone: string): DatedVisit {
  const local = toLocalInputValue(new Date(visit.visitedAt), timeZone);
  const day = local.slice(0, 10);
  return { ...visit, day, hour: Number(local.slice(11, 13)), weekday: weekdayOf(day) };
}

/** Fecha local "AAAA-MM-DD" de una visita. */
export const localDay = (iso: string, timeZone: string) => toLocalInputValue(new Date(iso), timeZone).slice(0, 10);

/** Ir por tu cuenta no cuenta como compañía. */
export const isAlone = (companions: string | null) => !companions?.trim() || /^sol[oa]$/i.test(companions.trim());

/** Semanas completas, de lunes a domingo, desde un lunes fijo. */
const weekOf = (day: string) => Math.floor(daysBetween("2024-01-01", day) / 7);

/** Semanas seguidas con al menos una visita: la racha viva (cuenta si la última fue esta semana o la pasada) y la mejor. */
export function weekStreak(days: readonly string[], today: string): { current: number; best: number } {
  const weeks = [...new Set(days.map(weekOf))].sort((a, b) => a - b);
  let run = 0;
  let best = 0;
  weeks.forEach((week, i) => {
    run = i > 0 && week === weeks[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  const alive = weeks.length > 0 && weekOf(today) - weeks[weeks.length - 1] <= 1;
  return { current: alive ? run : 0, best };
}

/** La cafetería a la que más vas y cuántas veces. */
export function topCafe(visits: readonly Pick<BadgeVisit, "cafeId" | "cafeName">[]): { cafeId: string; cafeName: string; visits: number } | null {
  const counts = new Map<string, { cafeId: string; cafeName: string; visits: number }>();
  for (const { cafeId, cafeName } of visits) {
    counts.set(cafeId, { cafeId, cafeName, visits: (counts.get(cafeId)?.visits ?? 0) + 1 });
  }
  return [...counts.values()].sort((a, b) => b.visits - a.visits)[0] ?? null;
}
