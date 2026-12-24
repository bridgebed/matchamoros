/** Cómo se leen y se sugieren los días con horario especial. Dominio puro. */
import { addDays, daysBetween, formatShortDate, weekdayOf } from "@/shared/lib/datetime";
import type { SpecialDay, Weekday } from "./hours";
import { DAY_NAME, describeRange } from "./schedule";

/** "Hoy, 24 dic", "Mañana, 25 dic" o "Viernes 1 ene". */
export function specialDayLabel(date: string, today: string): string {
  const inDays = daysBetween(today, date);
  if (inDays === 0) return `Hoy, ${formatShortDate(date)}`;
  if (inDays === 1) return `Mañana, ${formatShortDate(date)}`;
  return `${DAY_NAME[weekdayOf(date) as Weekday]} ${formatShortDate(date)}`;
}

/** "8:00 a.m. – 3:00 p.m." o "Cerrado". */
export const describeSpecialDay = (day: Pick<SpecialDay, "ranges">) => day.ranges.map(describeRange).join(", ") || "Cerrado";

/** De hoy en adelante, en orden. `horizonDays` limita qué tan lejos. */
export function upcomingSpecialDays(days: readonly SpecialDay[], today: string, horizonDays = Infinity): SpecialDay[] {
  return days
    .filter((d) => d.date >= today && daysBetween(today, d.date) <= horizonDays)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export interface SpecialDaySuggestion {
  date: string;
  /** Nombre de la fecha; null para hoy y mañana cuando no son festivos. */
  note: string | null;
}

/** Fechas fijas en que muchas cafeterías cierran o cambian su horario. */
const HOLIDAYS: readonly [monthDay: string, note: string][] = [
  ["01-01", "Año Nuevo"],
  ["05-01", "Día del Trabajo"],
  ["09-16", "Independencia"],
  ["11-02", "Día de Muertos"],
  ["12-24", "Nochebuena"],
  ["12-25", "Navidad"],
  ["12-31", "Fin de año"],
];
const HOLIDAY_WINDOW_DAYS = 30;

/** Atajos para el editor: hoy, mañana y los festivos de los próximos 30 días. */
export function holidaySuggestions(today: string): SpecialDaySuggestion[] {
  const notes = new Map(HOLIDAYS);
  return Array.from({ length: HOLIDAY_WINDOW_DAYS + 1 }, (_, i) => addDays(today, i))
    .map((date) => ({ date, note: notes.get(date.slice(5)) ?? null }))
    .filter((s, i) => i <= 1 || s.note !== null);
}
