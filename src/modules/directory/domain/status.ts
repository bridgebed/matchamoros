import { closingTime, DAY_NAME, formatTime, nextOpening, type LocalMoment } from "@/modules/cafes/domain";
import { isOpenNow } from "./filters";
import type { DirectoryCafe } from "./types";

export type OpenState = "open" | "closed" | "no-hours" | "temporarily-closed";

export function openState(cafe: DirectoryCafe, now: LocalMoment): OpenState {
  if (cafe.status === "temporarily_closed") return "temporarily-closed";
  if (cafe.hours.length === 0) return "no-hours";
  return isOpenNow(cafe, now) ? "open" : "closed";
}

export const OPEN_STATE_LABELS: Record<OpenState, string> = {
  open: "Abierto ahora",
  closed: "Cerrado ahora",
  "no-hours": "Sin horario",
  "temporarily-closed": "Cerrado temporalmente",
};

/** Estado con la hora que importa: "Abierto · cierra 8:00 p.m.", "Cerrado · abre mañana 8:00 a.m.". */
export function describeOpenState(cafe: DirectoryCafe, now: LocalMoment): string {
  const state = openState(cafe, now);
  if (state === "open") {
    const closes = closingTime(cafe.hours, now);
    return closes ? `Abierto · cierra ${formatTime(closes)}` : OPEN_STATE_LABELS.open;
  }
  if (state === "closed") {
    const next = nextOpening(cafe.hours, now);
    if (!next) return OPEN_STATE_LABELS.closed;
    const day = next.inDays === 0 ? "" : next.inDays === 1 ? "mañana " : `el ${DAY_NAME[next.weekday].toLowerCase()} `;
    return `Cerrado · abre ${day}${formatTime(next.opensAt)}`;
  }
  return OPEN_STATE_LABELS[state];
}

export const PRICE_LEVEL_LABELS: Record<number, string> = { 1: "$", 2: "$$", 3: "$$$", 4: "$$$$" };
