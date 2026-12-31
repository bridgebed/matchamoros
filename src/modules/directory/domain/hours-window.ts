/** Filtro por horas: "abiertas el viernes de 7 a 9 p.m.". Dominio puro. */
import {
  describeDays,
  describeRange,
  formatTime,
  hasScheduleToday,
  isOpenDuring,
  parseTime,
  rangesOn,
  type LocalMoment,
  type Weekday,
} from "@/modules/cafes/domain";
import { addDays } from "@/shared/lib/datetime";
import type { FilterSpec } from "./filters";
import type { DirectoryCafe } from "./types";

export interface HoursWindow {
  /** El próximo día de la semana con ese número, contando hoy. */
  weekday: Weekday;
  /** "HH:MM". Si `to` es menor que `from`, termina al día siguiente. */
  from: string;
  to: string;
  /** Abierta todo el rango, o aunque sea un rato. */
  match: "all" | "some";
}

/** Con este id se cuenta su uso en las estadísticas. */
export const HOURS_FILTER = { id: "horario", label: "Horario" } as const;

const MINUTES_PER_DAY = 24 * 60;
const STEP_MINUTES = 30;

const toTime = (minutes: number) => {
  const m = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** El inicio del día elegido, a partir de hoy. */
function dayOf(weekday: Weekday, now: LocalMoment): LocalMoment {
  const inDays = (weekday - now.weekday + 7) % 7;
  return { date: addDays(now.date, inDays), weekday, minutes: 0 };
}

export function hoursFilter(window: HoursWindow): FilterSpec {
  return {
    ...HOURS_FILTER,
    group: "estado",
    test: (cafe, { now }) =>
      cafe.status === "active" &&
      isOpenDuring(cafe.hours, cafe.specialDays, dayOf(window.weekday, now), { opensAt: window.from, closesAt: window.to }, window.match),
  };
}

/** No aparece porque nadie ha capturado su horario, no porque esté cerrada. */
export const lacksHours = (cafe: DirectoryCafe, { weekday }: HoursWindow, now: LocalMoment) =>
  cafe.status === "active" && !hasScheduleToday(cafe.hours, cafe.specialDays, dayOf(weekday, now));

/** "Hoy", "Mañana" o "Vie". */
export function dayLabel(weekday: Weekday, now: LocalMoment): string {
  const inDays = (weekday - now.weekday + 7) % 7;
  return inDays === 0 ? "Hoy" : inDays === 1 ? "Mañana" : describeDays([weekday]);
}

/** Los siete días que se pueden elegir, desde hoy. */
export const upcomingWeekdays = (now: LocalMoment) => Array.from({ length: 7 }, (_, i) => ((now.weekday + i) % 7) as Weekday);

export interface DayPart {
  label: string;
  from: string;
  to: string;
}

/** Para no elegir horas: los mismos cortes del día que el saludo (`greetingFor`). */
export const DAY_PARTS: readonly DayPart[] = [
  { label: "En la mañana", from: "07:00", to: "12:00" },
  { label: "En la tarde", from: "12:00", to: "19:00" },
  { label: "En la noche", from: "19:00", to: "23:00" },
];

export const isDayPart = (window: HoursWindow, part: DayPart) => window.from === part.from && window.to === part.to;

/** Elige una parte del día; basta que abran un rato. Si la de hoy ya pasó, es la de mañana. */
export function chooseDayPart(window: HoursWindow, { from, to }: DayPart, now: LocalMoment): HoursWindow {
  const isOver = window.weekday === now.weekday && parseTime(to) <= now.minutes;
  return { weekday: isOver ? (((now.weekday + 1) % 7) as Weekday) : window.weekday, from, to, match: "some" };
}

/** "Vie 7 a 9 p.m.", "Hoy 11:30 a.m. a 1 p.m." o "Vie en la tarde". */
export function describeWindow(window: HoursWindow, now: LocalMoment): string {
  const { weekday, from, to } = window;
  const part = DAY_PARTS.find((p) => isDayPart(window, p));
  if (part) return `${dayLabel(weekday, now)} ${part.label.toLowerCase()}`;
  const [start, startSuffix] = formatTime(from).replace(":00", "").split(" ");
  const [end, endSuffix] = formatTime(to).replace(":00", "").split(" ");
  const first = startSuffix === endSuffix && parseTime(from) < parseTime(to) ? start : `${start} ${startSuffix}`;
  return `${dayLabel(weekday, now)} ${first} a ${end} ${endSuffix}`;
}

/** "Vie: 8:00 a.m. – 8:00 p.m.", o null si ese día no abre ningún turno. */
export function describeHoursOn(cafe: DirectoryCafe, { weekday }: HoursWindow, now: LocalMoment): string | null {
  const ranges = rangesOn(cafe.hours, cafe.specialDays, dayOf(weekday, now), 0);
  return ranges.length > 0 ? `${dayLabel(weekday, now)}: ${ranges.map(describeRange).join(", ")}` : null;
}

/**
 * Para empezar a elegir: dos horas desde la próxima hora en punto; ya de noche, mañana temprano.
 * Basta que abran un rato: de 7 a 11 también sirve la que cierra a las 10.
 */
export function suggestedWindow(now: LocalMoment): HoursWindow {
  const next = Math.ceil(now.minutes / 60);
  const tomorrow = next > 21;
  const start = tomorrow ? 8 : Math.max(next, 7);
  return {
    weekday: (tomorrow ? (now.weekday + 1) % 7 : now.weekday) as Weekday,
    from: toTime(start * 60),
    to: toTime((start + 2) * 60),
    match: "some",
  };
}

/** Cambia la hora de inicio y conserva la duración, para no dejar un rango al revés. */
export function moveStart(window: HoursWindow, from: string): HoursWindow {
  return { ...window, from, to: toTime(parseTime(window.to) + parseTime(from) - parseTime(window.from)) };
}

/** Cada media hora del día, a partir de las 5 a.m. */
export const START_TIMES = Array.from({ length: MINUTES_PER_DAY / STEP_MINUTES }, (_, i) => toTime(5 * 60 + i * STEP_MINUTES));

/** Las horas en que puede terminar, de media hora después del inicio a casi un día. */
export const endTimes = (from: string) =>
  Array.from({ length: MINUTES_PER_DAY / STEP_MINUTES - 1 }, (_, i) => toTime(parseTime(from) + (i + 1) * STEP_MINUTES));

const PARAM = /^([0-6])-([01]\d|2[0-3])([03]0)-([01]\d|2[0-3])([03]0)(-rato)?$/;

/** "5-1900-2100", y con "-rato" si basta un rato. */
export const serializeWindow = ({ weekday, from, to, match }: HoursWindow) =>
  `${weekday}-${from.replace(":", "")}-${to.replace(":", "")}${match === "some" ? "-rato" : ""}`;

/** Lee lo que escribe `serializeWindow`; null si no tiene forma válida. */
export function parseWindow(value: string | undefined): HoursWindow | null {
  const m = PARAM.exec(value ?? "");
  if (!m) return null;
  const from = `${m[2]}:${m[3]}`;
  const to = `${m[4]}:${m[5]}`;
  return from === to ? null : { weekday: Number(m[1]) as Weekday, from, to, match: m[6] ? "some" : "all" };
}
