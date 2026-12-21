/**
 * Reglas de horario de una cafetería. Dominio puro: sin React ni Supabase.
 * Un día puede tener varios turnos y un turno puede cruzar la medianoche
 * (por ejemplo 18:00 a 01:00).
 */

/** 0 = domingo ... 6 = sábado, igual que `Date.getDay()` y que la tabla `cafe_hours`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface OpeningShift {
  weekday: Weekday;
  /** "HH:MM" en hora local de la cafetería. */
  opensAt: string;
  /** "HH:MM" en hora local. Si es menor o igual a `opensAt`, cierra al día siguiente. */
  closesAt: string;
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

function shiftCovers(shift: OpeningShift, moment: LocalMoment): boolean {
  const opens = parseTime(shift.opensAt);
  const closes = parseTime(shift.closesAt);
  const crossesMidnight = closes <= opens;

  if (shift.weekday === moment.weekday) {
    return crossesMidnight
      ? moment.minutes >= opens
      : moment.minutes >= opens && moment.minutes < closes;
  }

  const previousDay = ((moment.weekday + 6) % 7) as Weekday;
  return crossesMidnight && shift.weekday === previousDay && moment.minutes < closes;
}

/** ¿La cafetería está abierta en ese momento local? */
export function isOpenAtMoment(
  shifts: readonly OpeningShift[],
  moment: LocalMoment,
): boolean {
  if (moment.minutes < 0 || moment.minutes >= MINUTES_PER_DAY) {
    throw new Error("Minutos fuera de rango");
  }
  return shifts.some((shift) => shiftCovers(shift, moment));
}

/** ¿La cafetería está abierta en ese instante, según su zona horaria? */
export function isOpenAt(
  shifts: readonly OpeningShift[],
  date: Date,
  timeZone: string,
): boolean {
  return isOpenAtMoment(shifts, toLocalMoment(date, timeZone));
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
export function closingTime(shifts: readonly OpeningShift[], moment: LocalMoment): string | null {
  // Minutos que faltan para cerrar; un cierre "antes" de ahora es de la madrugada siguiente.
  const remaining = (s: OpeningShift) => (parseTime(s.closesAt) - moment.minutes + MINUTES_PER_DAY) % MINUTES_PER_DAY || MINUTES_PER_DAY;
  const current = shifts.filter((s) => shiftCovers(s, moment)).sort((a, b) => remaining(b) - remaining(a));
  return current[0]?.closesAt ?? null;
}

export interface NextOpening {
  /** 0 = hoy, 1 = mañana... */
  inDays: number;
  weekday: Weekday;
  opensAt: string;
}

/** Próxima vez que abre después de ese momento, o null si no tiene horario. */
export function nextOpening(shifts: readonly OpeningShift[], moment: LocalMoment): NextOpening | null {
  for (let inDays = 0; inDays <= 7; inDays++) {
    const weekday = ((moment.weekday + inDays) % 7) as Weekday;
    const opensAt = shifts
      .filter((s) => s.weekday === weekday && (inDays > 0 || parseTime(s.opensAt) > moment.minutes))
      .map((s) => s.opensAt)
      .sort()[0];
    if (opensAt) return { inDays, weekday, opensAt };
  }
  return null;
}
