import { addDays } from "@/shared/lib/datetime";
import { plural } from "@/shared/lib/text";

/** Lo que se cuenta en la ficha pública; la base acepta los mismos (track_cafe_event). */
export const CAFE_EVENTS = [
  { key: "view", label: "Visitas a tu ficha" },
  { key: "directions", label: "Toques en «Cómo llegar»" },
  { key: "contact", label: "Toques en Instagram, teléfono o sitio" },
] as const;
export type CafeEvent = (typeof CAFE_EVENTS)[number]["key"];

/** Total de un día, con la fecha local de Matamoros. */
export interface DailyStat {
  date: string;
  event: CafeEvent;
  total: number;
}

export const STATS_DAYS = 30;

/** Desde qué fecha se necesitan datos: el periodo y el anterior, para comparar. */
export const statsSince = (today: string) => addDays(today, 1 - STATS_DAYS * 2);

export interface StatsSummary {
  /** `previous` es nulo mientras el periodo anterior no esté completo: compararlo engañaría. */
  totals: Record<CafeEvent, { current: number; previous: number | null }>;
  /** Visitas de cada día del periodo, con ceros, de la más vieja a hoy. */
  days: { date: string; views: number }[];
}

export function summarizeStats(stats: readonly DailyStat[], today: string): StatsSummary {
  const start = addDays(today, 1 - STATS_DAYS);
  const sum = (event: CafeEvent, current: boolean) =>
    stats.filter((s) => s.event === event && s.date >= start === current).reduce((total, s) => total + s.total, 0);
  // Los días sin visitas no se guardan: se da por completo si ya se contaba en su primera semana.
  const complete = stats.some((s) => s.date < addDays(statsSince(today), 7));
  const both = (event: CafeEvent) => ({ current: sum(event, true), previous: complete ? sum(event, false) : null });
  const views = new Map(stats.filter((s) => s.event === "view").map((s) => [s.date, s.total]));
  return {
    totals: { view: both("view"), directions: both("directions"), contact: both("contact") },
    days: Array.from({ length: STATS_DAYS }, (_, i) => addDays(start, i)).map((date) => ({ date, views: views.get(date) ?? 0 })),
  };
}

/** "12 visitas a la ficha en 30 días · 3 en «Cómo llegar»" */
export const describeStats = ({ totals }: StatsSummary) =>
  `${plural(totals.view.current, "visita", "visitas")} a la ficha en ${STATS_DAYS} días · ${totals.directions.current} en «Cómo llegar»`;
