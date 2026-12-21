import { describeDays, formatTime, parseTime, type LocalMoment, type Weekday } from "@/modules/cafes/domain";
import type { Happening } from "./schemas";

/**
 * Cuándo toca un evento o promo. Todo es con fechas locales "AAAA-MM-DD"
 * (las de Matamoros), así que la aritmética se hace en UTC sin sorpresas de horario de verano.
 */

const DAY_MS = 86_400_000;
const toUtc = (d: string) => Date.parse(`${d}T00:00:00Z`);

export function addDays(d: string, days: number): string {
  return new Date(toUtc(d) + days * DAY_MS).toISOString().slice(0, 10);
}

export const weekdayOf = (d: string) => new Date(toUtc(d)).getUTCDay();
const daysBetween = (a: string, b: string) => Math.round((toUtc(b) - toUtc(a)) / DAY_MS);

/** ¿Aplica en esa fecha (sin ver la hora)? */
export function appliesOn(h: Pick<Happening, "startsOn" | "endsOn" | "weekdays">, d: string): boolean {
  if (d < h.startsOn || (h.endsOn && d > h.endsOn)) return false;
  return h.weekdays.length === 0 || h.weekdays.includes(weekdayOf(d));
}

/** Primera fecha desde `from` en que aplica, o null si ya no vuelve a tocar. */
export function nextDate(h: Happening, from: string): string | null {
  const start = from > h.startsOn ? from : h.startsOn;
  for (let i = 0; i < 7; i++) {
    const d = addDays(start, i);
    if (appliesOn(h, d)) return d;
  }
  return null;
}

export type HappeningState = "now" | "today" | "upcoming";
export interface HappeningStatus {
  state: HappeningState;
  /** Fecha de la próxima ocasión (hoy si es now/today). */
  date: string;
}

/** Estado respecto al momento dado; null si ya terminó o no vuelve a tocar. */
export function happeningStatus(h: Happening, now: LocalMoment): HappeningStatus | null {
  if (appliesOn(h, now.date)) {
    const over = h.endsAt !== null && now.minutes >= parseTime(h.endsAt);
    if (!over) {
      const started = h.startsAt === null || now.minutes >= parseTime(h.startsAt);
      return { state: started ? "now" : "today", date: now.date };
    }
  }
  const next = nextDate(h, addDays(now.date, 1));
  return next ? { state: "upcoming", date: next } : null;
}

export interface ScheduledHappening<T extends Happening = Happening> {
  happening: T;
  status: HappeningStatus;
}

const STATE_ORDER: Record<HappeningState, number> = { now: 0, today: 1, upcoming: 2 };

/**
 * Lo vigente o próximo (dentro de `horizonDays`), ordenado: pasando ahora,
 * más tarde hoy y luego por fecha.
 */
export function scheduleHappenings<T extends Happening>(list: T[], now: LocalMoment, horizonDays = 45): ScheduledHappening<T>[] {
  return list
    .flatMap((happening) => {
      const status = happeningStatus(happening, now);
      return status && daysBetween(now.date, status.date) <= horizonDays ? [{ happening, status }] : [];
    })
    .sort(
      (a, b) =>
        STATE_ORDER[a.status.state] - STATE_ORDER[b.status.state] ||
        a.status.date.localeCompare(b.status.date) ||
        (a.happening.startsAt ?? "").localeCompare(b.happening.startsAt ?? "") ||
        a.happening.title.localeCompare(b.happening.title, "es"),
    );
}

/** ¿Hay algo hoy (ahora o más tarde)? */
export const isHappeningToday = (h: Happening, now: LocalMoment) => {
  const s = happeningStatus(h, now);
  return s !== null && s.state !== "upcoming";
};

const WEEKDAY_SHORT = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const WEEKDAY_PLURAL = ["domingos", "lunes", "martes", "miércoles", "jueves", "viernes", "sábados"];
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "2026-12-20" → "20 dic" */
export function formatShortDate(d: string): string {
  return `${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
}

const listJoin = (items: string[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;

/** "7:00 p.m. – 9:00 p.m.", "desde 7:00 p.m." o null. */
export function formatTimeRange(h: Pick<Happening, "startsAt" | "endsAt">): string | null {
  if (!h.startsAt) return null;
  return h.endsAt ? `${formatTime(h.startsAt)} – ${formatTime(h.endsAt)}` : `desde ${formatTime(h.startsAt)}`;
}

/** Texto corto de cuándo: "Hoy · 7:00 p.m. – 9:00 p.m.", "Mañana", "sáb 20 dic", "Los martes · hasta 31 dic". */
export function describeWhen(h: Happening, status: HappeningStatus, now: LocalMoment): string {
  const parts: string[] = [];
  const offset = daysBetween(now.date, status.date);
  const isOneDay = h.endsOn === h.startsOn;

  if (status.state === "now" && h.startsAt === null) parts.push(isOneDay ? "Hoy" : "Ahora");
  else if (offset === 0) parts.push("Hoy");
  else if (offset === 1) parts.push("Mañana");
  else parts.push(`${WEEKDAY_SHORT[weekdayOf(status.date)]} ${formatShortDate(status.date)}`);

  const time = formatTimeRange(h);
  if (time) parts.push(time);

  if (!isOneDay) {
    if (h.weekdays.length > 0 && h.weekdays.length < 7) {
      parts.push(`Los ${listJoin(h.weekdays.map((d) => WEEKDAY_PLURAL[d]))}`);
    }
    if (h.endsOn) parts.push(`hasta ${formatShortDate(h.endsOn)}`);
  }
  return parts.join(" · ");
}

/** Etiqueta corta de cuándo toca: "Ahora", "Hoy", "Mañana" o "sáb 20 dic". */
export function whenLabel(status: HappeningStatus, now: LocalMoment): string {
  if (status.state === "now") return "Ahora";
  if (status.state === "today") return "Hoy";
  if (daysBetween(now.date, status.date) === 1) return "Mañana";
  return `${WEEKDAY_SHORT[weekdayOf(status.date)]} ${formatShortDate(status.date)}`;
}

/** La regla completa, sin la fecha próxima: "Lun a Vie · 4:00 p.m. – 6:00 p.m. · hasta el 31 dic". */
export function describeRule(h: Pick<Happening, "startsOn" | "endsOn" | "weekdays" | "startsAt" | "endsAt">): string {
  const time = formatTimeRange(h);
  if (h.endsOn === h.startsOn) return time ?? "Todo el día";
  const days = h.weekdays.length > 0 ? describeDays(h.weekdays as Weekday[]) : "Todos los días";
  return [days, time, h.endsOn ? `hasta el ${formatShortDate(h.endsOn)}` : null].filter(Boolean).join(" · ");
}

/** Para ordenar la lista del diario: vigente (ya empezó), próxima o pasada. */
export type HappeningPhase = "current" | "upcoming" | "past";

export function happeningPhase(h: Happening, now: LocalMoment): HappeningPhase {
  if (happeningStatus(h, now) === null) return "past";
  return h.startsOn > now.date ? "upcoming" : "current";
}
