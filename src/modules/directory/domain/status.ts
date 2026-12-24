import {
  closingTime,
  DAY_NAME,
  formatTime,
  hasScheduleToday,
  nextOpening,
  type LocalMoment,
  type NextOpening,
} from "@/modules/cafes/domain";
import { addDays, formatShortDate } from "@/shared/lib/datetime";
import { isOpenNow } from "./filters";
import type { DirectoryCafe } from "./types";

export type OpenState = "open" | "closed" | "no-hours" | "temporarily-closed";

export function openState(cafe: DirectoryCafe, now: LocalMoment): OpenState {
  if (cafe.status === "temporarily_closed") return "temporarily-closed";
  if (isOpenNow(cafe, now)) return "open";
  return hasScheduleToday(cafe.hours, cafe.specialDays, now) ? "closed" : "no-hours";
}

export const OPEN_STATE_LABELS: Record<OpenState, string> = {
  open: "Abierto ahora",
  closed: "Cerrado ahora",
  "no-hours": "Sin horario",
  "temporarily-closed": "Cerrado temporalmente",
};

/** "", "mañana ", "el viernes " o, a más de una semana, "el 4 ene ". */
function describeDay({ inDays, weekday }: NextOpening, now: LocalMoment): string {
  if (inDays === 0) return "";
  if (inDays === 1) return "mañana ";
  return inDays <= 7 ? `el ${DAY_NAME[weekday].toLowerCase()} ` : `el ${formatShortDate(addDays(now.date, inDays))} `;
}

/** Estado con la hora que importa: "Abierto · cierra 8:00 p.m.", "Cerrado · abre mañana 8:00 a.m.". */
export function describeOpenState(cafe: DirectoryCafe, now: LocalMoment): string {
  const state = openState(cafe, now);
  if (state === "open") {
    const closes = closingTime(cafe.hours, now, cafe.specialDays);
    return closes ? `Abierto · cierra ${formatTime(closes)}` : OPEN_STATE_LABELS.open;
  }
  if (state === "closed") {
    const next = nextOpening(cafe.hours, now, cafe.specialDays);
    if (!next) return OPEN_STATE_LABELS.closed;
    return `Cerrado · abre ${describeDay(next, now)}${formatTime(next.opensAt)}`;
  }
  return OPEN_STATE_LABELS[state];
}

export const PRICE_LEVEL_LABELS: Record<number, string> = { 1: "$", 2: "$$", 3: "$$$", 4: "$$$$" };
