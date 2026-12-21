/**
 * Horario capturado por bloques: un grupo de días que comparten los mismos turnos
 * (L–V de 8 a 20, S–D de 9 a 14). La base de datos sigue guardando un turno por día;
 * esto solo cambia cómo se captura y se lee. Dominio puro.
 */
import { formatTime, parseTime, type OpeningShift, type Weekday } from "./hours";

export interface TimeRange {
  opensAt: string;
  closesAt: string;
}

export interface ScheduleBlock {
  days: Weekday[];
  ranges: TimeRange[];
}

/** Lunes primero, como se lee un horario en México. */
export const WEEK_ORDER: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 0];

export const DAY_SHORT: Record<Weekday, string> = { 1: "L", 2: "M", 3: "Mi", 4: "J", 5: "V", 6: "S", 0: "D" };
export const DAY_NAME: Record<Weekday, string> = {
  1: "Lunes",
  2: "Martes",
  3: "Miércoles",
  4: "Jueves",
  5: "Viernes",
  6: "Sábado",
  0: "Domingo",
};
const DAY_ABBR: Record<Weekday, string> = { 1: "Lun", 2: "Mar", 3: "Mié", 4: "Jue", 5: "Vie", 6: "Sáb", 0: "Dom" };

export const DEFAULT_RANGE: TimeRange = { opensAt: "08:00", closesAt: "20:00" };
const WEEKEND_RANGE: TimeRange = { opensAt: "09:00", closesAt: "14:00" };

const byWeekOrder = (a: Weekday, b: Weekday) => WEEK_ORDER.indexOf(a) - WEEK_ORDER.indexOf(b);
const sortRanges = (ranges: TimeRange[]) => [...ranges].sort((a, b) => a.opensAt.localeCompare(b.opensAt));
const rangesKey = (ranges: TimeRange[]) => sortRanges(ranges).map((r) => `${r.opensAt}-${r.closesAt}`).join(",");

/** Junta los días que tienen exactamente los mismos turnos. Los días sin turnos quedan fuera (cerrado). */
export function toBlocks(shifts: readonly OpeningShift[]): ScheduleBlock[] {
  const blocks = new Map<string, ScheduleBlock>();
  for (const day of WEEK_ORDER) {
    const ranges = sortRanges(
      shifts.filter((s) => s.weekday === day).map(({ opensAt, closesAt }) => ({ opensAt, closesAt })),
    );
    if (ranges.length === 0) continue;
    const key = rangesKey(ranges);
    const block = blocks.get(key);
    if (block) block.days.push(day);
    else blocks.set(key, { days: [day], ranges });
  }
  return [...blocks.values()];
}

/** De vuelta a un turno por día, listo para guardar. Si un día aparece en dos bloques, gana el primero. */
export function toShifts(blocks: readonly ScheduleBlock[]): OpeningShift[] {
  const seen = new Set<Weekday>();
  const shifts: OpeningShift[] = [];
  for (const block of blocks) {
    for (const day of [...block.days].sort(byWeekOrder)) {
      if (seen.has(day)) continue;
      seen.add(day);
      for (const r of block.ranges) shifts.push({ weekday: day, opensAt: r.opensAt, closesAt: r.closesAt });
    }
  }
  return shifts.sort((a, b) => byWeekOrder(a.weekday, b.weekday) || a.opensAt.localeCompare(b.opensAt));
}

/** Prende o apaga un día en un bloque. Al prenderlo, se quita de los demás (un día vive en un solo bloque). */
export function toggleDay(blocks: readonly ScheduleBlock[], index: number, day: Weekday): ScheduleBlock[] {
  const isOn = blocks[index]?.days.includes(day) ?? false;
  return blocks.map((b, i) => {
    if (i === index) {
      const days = isOn ? b.days.filter((d) => d !== day) : [...b.days, day];
      return { ...b, days: days.sort(byWeekOrder) };
    }
    return isOn ? b : { ...b, days: b.days.filter((d) => d !== day) };
  });
}

/** Días que no están en ningún bloque. */
export function closedDays(blocks: readonly ScheduleBlock[]): Weekday[] {
  const used = new Set(blocks.flatMap((b) => b.days));
  return WEEK_ORDER.filter((d) => !used.has(d));
}

export type SchedulePreset = "all-week" | "weekdays-weekend";

/** Atajos para no capturar día por día. Usa los turnos del primer bloque si ya hay. */
export function applyPreset(preset: SchedulePreset, current: readonly ScheduleBlock[]): ScheduleBlock[] {
  const base = current[0]?.ranges ?? [DEFAULT_RANGE];
  if (preset === "all-week") return [{ days: [...WEEK_ORDER], ranges: base }];
  const weekend = current[1]?.ranges ?? [WEEKEND_RANGE];
  return [
    { days: [1, 2, 3, 4, 5], ranges: base },
    { days: [6, 0], ranges: weekend },
  ];
}

/** "Lun a Vie", "Sáb y Dom", "Lun, Mié y Vie", "Todos los días". */
export function describeDays(days: readonly Weekday[]): string {
  const sorted = [...days].sort(byWeekOrder);
  if (sorted.length === 7) return "Todos los días";
  const positions = sorted.map((d) => WEEK_ORDER.indexOf(d));
  const consecutive = positions.every((p, i) => i === 0 || p === positions[i - 1] + 1);
  const names = sorted.map((d) => DAY_ABBR[d]);
  if (sorted.length >= 3 && consecutive) return `${names[0]} a ${names.at(-1)}`;
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} y ${names.at(-1)}`;
}

/** "8:00 a.m. – 8:00 p.m." */
export function describeRange(r: TimeRange): string {
  return `${formatTime(r.opensAt)} – ${formatTime(r.closesAt)}`;
}

/** El turno cruza la medianoche (cierra al día siguiente). */
export function crossesMidnight(r: TimeRange): boolean {
  try {
    return parseTime(r.closesAt) <= parseTime(r.opensAt);
  } catch {
    return false;
  }
}

export interface ScheduleRow {
  days: Weekday[];
  /** "Lun a Vie" */
  label: string;
  /** "8:00 a.m. – 8:00 p.m." o "Cerrado". */
  hours: string;
}

/** El horario agrupado por días con los mismos turnos; al final, los días que cierra. */
export function scheduleRows(shifts: readonly OpeningShift[]): ScheduleRow[] {
  const blocks = toBlocks(shifts);
  const rows = blocks.map((b) => ({ days: b.days, label: describeDays(b.days), hours: b.ranges.map(describeRange).join(", ") }));
  const closed = closedDays(blocks);
  if (blocks.length > 0 && closed.length > 0) rows.push({ days: closed, label: describeDays(closed), hours: "Cerrado" });
  return rows;
}

/** Renglones para leer el horario: "Lun a Vie · 8:00 a.m. – 8:00 p.m.". */
export function describeSchedule(shifts: readonly OpeningShift[]): string[] {
  return scheduleRows(shifts).map((r) => `${r.label} · ${r.hours}`);
}
