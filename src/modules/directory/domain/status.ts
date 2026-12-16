import { parseTime, type LocalMoment, type OpeningShift } from "@/modules/cafes/domain";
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

export const WEEKDAY_LABELS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

/** "08:00" → "8:00 a.m." */
export function formatTime(hhmm: string): string {
  const minutes = parseTime(hhmm);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const suffix = h < 12 ? "a.m." : "p.m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** Horario semanal empezando en lunes, con los turnos de cada día ya formateados. */
export function weeklySchedule(hours: OpeningShift[]): { weekday: number; label: string; shifts: string[] }[] {
  return [1, 2, 3, 4, 5, 6, 0].map((weekday) => ({
    weekday,
    label: WEEKDAY_LABELS[weekday],
    shifts: hours
      .filter((h) => h.weekday === weekday)
      .sort((a, b) => a.opensAt.localeCompare(b.opensAt))
      .map((h) => `${formatTime(h.opensAt)} – ${formatTime(h.closesAt)}`),
  }));
}

export const PRICE_LEVEL_LABELS: Record<number, string> = { 1: "$", 2: "$$", 3: "$$$", 4: "$$$$" };
