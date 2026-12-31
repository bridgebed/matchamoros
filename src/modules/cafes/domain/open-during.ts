/** Si una cafetería abre en un rango de horas de un día ("el viernes de 7 a 9 p.m."). Dominio puro. */
import { parseTime, rangesOn, type LocalMoment, type OpeningShift, type SpecialDay, type TimeRange } from "./hours";

const MINUTES_PER_DAY = 24 * 60;
/** "Cierra 23:59" se captura para decir medianoche: el minuto que falta no cuenta como cerrado. */
const LAST_MINUTE = MINUTES_PER_DAY - 1;

type Interval = [start: number, end: number];

/** Minutos desde la medianoche del día del momento, `offset` días después. */
function toInterval({ opensAt, closesAt }: TimeRange, offset: number): Interval {
  const start = parseTime(opensAt);
  const close = parseTime(closesAt);
  const end = close === LAST_MINUTE ? MINUTES_PER_DAY : close <= start ? close + MINUTES_PER_DAY : close;
  return [start + offset * MINUTES_PER_DAY, end + offset * MINUTES_PER_DAY];
}

/**
 * ¿Abre durante ese rango del día de `day`? Con "all" debe estar abierta todo el rango, sin cerrar en
 * medio; con "some" basta un rato. Si el rango termina antes de empezar, acaba al día siguiente.
 */
export function isOpenDuring(
  shifts: readonly OpeningShift[],
  special: readonly SpecialDay[],
  day: LocalMoment,
  range: TimeRange,
  match: "all" | "some",
): boolean {
  const [from, to] = toInterval(range, 0);
  // Ayer puede cerrar de madrugada, y el rango puede terminar mañana.
  const open = [-1, 0, 1]
    .flatMap((offset) => rangesOn(shifts, special, day, offset).map((r) => toInterval(r, offset)))
    .filter(([start, end]) => start < to && end > from)
    .sort((a, b) => a[0] - b[0]);
  if (match === "some") return open.length > 0;
  let coveredUntil = from;
  for (const [start, end] of open) {
    if (start > coveredUntil) return false;
    coveredUntil = Math.max(coveredUntil, end);
  }
  return coveredUntil >= to;
}
