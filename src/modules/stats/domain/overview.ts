import type { ProfileGapKey } from "@/modules/cafes/domain";
import { addDays } from "@/shared/lib/datetime";
import { STATS_DAYS, type CafeEvent, type DailyStat } from "./stats";

/** Lo que se necesita saber de una cafetería para comparar sus estadísticas con las demás. */
export interface ComparableCafe {
  id: string;
  name: string;
  place: string;
  isPublished: boolean;
  status: "active" | "temporarily_closed" | "closed";
  gaps: ProfileGapKey[];
}

export type CafeDailyStat = DailyStat & { cafeId: string };

export interface CafeTotals {
  cafe: ComparableCafe;
  totals: Record<CafeEvent, number>;
  /** Visitas de los últimos 7 días y de los 7 anteriores. */
  week: number;
  previousWeek: number;
}

export interface StatsOverview {
  totals: Record<CafeEvent, number>;
  /** Todas las publicadas, de más a menos visitas. */
  all: CafeTotals[];
  /** Con visitas y algo por completar: qué ficha llenar primero. */
  incomplete: CafeTotals[];
  /** Con más visitas que la semana anterior: buen momento para un post. */
  rising: CafeTotals[];
  /** Muy vistas y con pocos toques en «Cómo llegar» para lo normal del directorio. */
  fewDirections: CafeTotals[];
  /** Desde qué fecha se pueden comparar dos semanas; `null` si ya se puede. */
  comparableFrom: string | null;
}

const WEEK = 7;
/** Con menos que esto, una o dos personas cambian el resultado. */
const MIN_WEEK_VIEWS = 5;
export const MIN_VIEWS_FOR_DIRECTIONS = 20;
/** Se señala a la que tiene menos de la mitad de lo normal. */
const LOW_DIRECTIONS_SHARE = 0.5;

/** Desde qué fecha se necesitan datos para comparar cafeterías. */
export const overviewSince = (today: string) => addDays(today, 1 - STATS_DAYS);

const noTotals = (): Record<CafeEvent, number> => ({ view: 0, directions: 0, contact: 0 });

/** Compara las cafeterías publicadas en los últimos 30 días. `today` es la fecha local. */
export function buildOverview(cafes: readonly ComparableCafe[], stats: readonly CafeDailyStat[], today: string): StatsOverview {
  const since = overviewSince(today);
  const weekStart = addDays(today, 1 - WEEK);
  const previousStart = addDays(today, 1 - WEEK * 2);
  const byCafe = new Map<string, CafeTotals>(
    cafes.filter((c) => c.isPublished).map((cafe) => [cafe.id, { cafe, totals: noTotals(), week: 0, previousWeek: 0 }]),
  );
  const totals = noTotals();
  let first: string | null = null;

  for (const s of stats) {
    if (s.date < since) continue;
    if (first === null || s.date < first) first = s.date;
    const row = byCafe.get(s.cafeId);
    if (!row) continue;
    totals[s.event] += s.total;
    row.totals[s.event] += s.total;
    if (s.event !== "view") continue;
    if (s.date >= weekStart) row.week += s.total;
    else if (s.date >= previousStart) row.previousWeek += s.total;
  }

  const all = [...byCafe.values()].sort((a, b) => b.totals.view - a.totals.view || a.cafe.name.localeCompare(b.cafe.name, "es"));
  // A una que ya cerró no se le hace un post ni se le completa la ficha.
  const open = all.filter((r) => r.cafe.status !== "closed");
  const comparable = first !== null && first <= previousStart;
  const usualDirections = totals.view > 0 ? totals.directions / totals.view : 0;

  return {
    totals,
    all,
    incomplete: open.filter((r) => r.totals.view > 0 && r.cafe.gaps.length > 0),
    rising: comparable
      ? open
          .filter((r) => r.week >= MIN_WEEK_VIEWS && r.week > r.previousWeek)
          .sort((a, b) => b.week - b.previousWeek - (a.week - a.previousWeek))
      : [],
    fewDirections: open.filter(
      (r) => r.totals.view >= MIN_VIEWS_FOR_DIRECTIONS && r.totals.directions / r.totals.view < usualDirections * LOW_DIRECTIONS_SHARE,
    ),
    comparableFrom: comparable ? null : addDays(first ?? today, WEEK * 2 - 1),
  };
}
