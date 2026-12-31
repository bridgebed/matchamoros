/**
 * Reglas de horario de una cafetería. Dominio puro: sin React ni Supabase.
 * Un día puede tener varios turnos y un turno puede cruzar la medianoche
 * (por ejemplo 18:00 a 01:00).
 */

import { addDays, daysBetween } from "@/shared/lib/datetime";

/** 0 = domingo ... 6 = sábado, igual que `Date.getDay()` y que la tabla `cafe_hours`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface TimeRange {
  /** "HH:MM" en hora local de la cafetería. */
  opensAt: string;
  /** "HH:MM" en hora local. Si es menor o igual a `opensAt`, cierra al día siguiente. */
  closesAt: string;
}

export interface OpeningShift extends TimeRange {
  weekday: Weekday;
}

/** Horario de una fecha concreta: ese día cuenta en lugar del semanal. */
export interface SpecialDay {
  /** Fecha local "AAAA-MM-DD". */
  date: string;
  /** Sin turnos = cerrado todo el día. */
  ranges: TimeRange[];
  /** Motivo, p. ej. "Nochebuena". */
  note: string | null;
}

export interface LocalMoment {
  /** Fecha local "AAAA-MM-DD". */
  date: string;
  weekday: Weekday;
  /** Minutos desde la medianoche local. */
  minutes: number;
}

const MINUTES_PER_DAY = 24 * 60;

export function parseTime(value: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) throw new Error(`Hora inválida: "${value}" (se espera HH:MM)`);
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Convierte un instante a día de la semana y minutos en la zona horaria dada. */
export function toLocalMoment(date: Date, timeZone: string): LocalMoment {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    weekday: weekdays.indexOf(get("weekday")) as Weekday,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/** Turnos que empiezan `offset` días después del momento. Un día especial sustituye al horario semanal. */
export function rangesOn(shifts: readonly OpeningShift[], special: readonly SpecialDay[], moment: LocalMoment, offset: number) {
  if (special.length > 0) {
    const date = addDays(moment.date, offset);
    const day = special.find((s) => s.date === date);
    if (day) return day.ranges;
  }
  const weekday = (moment.weekday + offset + 7) % 7;
  return shifts.filter((s) => s.weekday === weekday);
}

/** Turnos en curso: los de hoy y los de ayer que cruzan la medianoche. */
function currentRanges(shifts: readonly OpeningShift[], special: readonly SpecialDay[], moment: LocalMoment) {
  const crosses = (r: TimeRange) => parseTime(r.closesAt) <= parseTime(r.opensAt);
  const today = rangesOn(shifts, special, moment, 0).filter(
    (r) => moment.minutes >= parseTime(r.opensAt) && (crosses(r) || moment.minutes < parseTime(r.closesAt)),
  );
  const yesterday = rangesOn(shifts, special, moment, -1).filter((r) => crosses(r) && moment.minutes < parseTime(r.closesAt));
  return [...today, ...yesterday];
}

/** ¿La cafetería está abierta en ese momento local? */
export function isOpenAtMoment(
  shifts: readonly OpeningShift[],
  moment: LocalMoment,
  special: readonly SpecialDay[] = [],
): boolean {
  if (moment.minutes < 0 || moment.minutes >= MINUTES_PER_DAY) {
    throw new Error("Minutos fuera de rango");
  }
  return currentRanges(shifts, special, moment).length > 0;
}

/** El día especial de esa fecha, si lo hay. */
export const specialDayOn = (special: readonly SpecialDay[], date: string): SpecialDay | null =>
  special.find((s) => s.date === date) ?? null;

/** ¿Se sabe a qué hora abre hoy? Sin horario semanal, basta con que hoy tenga horario especial. */
export const hasScheduleToday = (shifts: readonly OpeningShift[], special: readonly SpecialDay[], now: LocalMoment) =>
  shifts.length > 0 || specialDayOn(special, now.date) !== null;

/** ¿La cafetería está abierta en ese instante, según su zona horaria? */
export function isOpenAt(
  shifts: readonly OpeningShift[],
  date: Date,
  timeZone: string,
  special: readonly SpecialDay[] = [],
): boolean {
  return isOpenAtMoment(shifts, toLocalMoment(date, timeZone), special);
}

/** "08:00" → "8:00 a.m." */
export function formatTime(hhmm: string): string {
  const minutes = parseTime(hhmm);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const suffix = h < 12 ? "a.m." : "p.m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** A qué hora cierra el turno en curso ("HH:MM"), o null si está cerrada. Con turnos encimados, gana el que cierra más tarde. */
export function closingTime(
  shifts: readonly OpeningShift[],
  moment: LocalMoment,
  special: readonly SpecialDay[] = [],
): string | null {
  // Minutos que faltan para cerrar; un cierre "antes" de ahora es de la madrugada siguiente.
  const remaining = (s: TimeRange) => (parseTime(s.closesAt) - moment.minutes + MINUTES_PER_DAY) % MINUTES_PER_DAY || MINUTES_PER_DAY;
  const current = currentRanges(shifts, special, moment).sort((a, b) => remaining(b) - remaining(a));
  return current[0]?.closesAt ?? null;
}

export interface NextOpening {
  /** 0 = hoy, 1 = mañana... */
  inDays: number;
  weekday: Weekday;
  opensAt: string;
}

/** Próxima vez que abre después de ese momento, o null si no tiene horario. */
export function nextOpening(
  shifts: readonly OpeningShift[],
  moment: LocalMoment,
  special: readonly SpecialDay[] = [],
): NextOpening | null {
  // Una semana alcanza para el horario normal; los días especiales pueden alargar el cierre o ser la única apertura.
  const lastSpecial = Math.max(0, ...special.map((s) => daysBetween(moment.date, s.date)));
  for (let inDays = 0; inDays <= lastSpecial + 7; inDays++) {
    const weekday = ((moment.weekday + inDays) % 7) as Weekday;
    const opensAt = rangesOn(shifts, special, moment, inDays)
      .filter((s) => inDays > 0 || parseTime(s.opensAt) > moment.minutes)
      .map((s) => s.opensAt)
      .sort()[0];
    if (opensAt) return { inDays, weekday, opensAt };
  }
  return null;
}
