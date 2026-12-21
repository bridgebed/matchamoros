/** Fechas en la zona horaria de la app: el celular captura hora local, la base guarda UTC. */

function partsIn(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour"), minute: get("minute") };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Instante → valor para <input type="datetime-local"> ("2026-12-16T08:30") en la zona dada. */
export function toLocalInputValue(date: Date, timeZone: string): string {
  const p = partsIn(date, timeZone);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

const LOCAL_INPUT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

export function isLocalInputValue(value: string): boolean {
  return LOCAL_INPUT.test(value);
}

/**
 * Valor de <input type="datetime-local"> en la zona dada → instante UTC.
 * Corrige el desfase dos veces para respetar cambios de horario de verano.
 */
export function fromLocalInputValue(value: string, timeZone: string): Date {
  const match = LOCAL_INPUT.exec(value);
  if (!match) throw new Error(`Fecha inválida: "${value}"`);
  const [, y, mo, d, h, mi] = match.map(Number);
  const wanted = Date.UTC(y, mo - 1, d, h, mi);
  let guess = wanted;
  for (let i = 0; i < 2; i++) {
    const p = partsIn(new Date(guess), timeZone);
    const seen = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    guess += wanted - seen;
  }
  return new Date(guess);
}

/** Clave "2026-12" del mes local, para agrupar la bitácora. */
export function localMonthKey(date: Date, timeZone: string): string {
  const p = partsIn(date, timeZone);
  return `${p.year}-${pad(p.month)}`;
}

/** Saludo según la hora local: "Buenos días", "Buenas tardes" o "Buenas noches". */
export function greetingFor(date: Date, timeZone: string): string {
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(date));
  if (hour >= 5 && hour < 12) return "Buenos días";
  if (hour >= 12 && hour < 19) return "Buenas tardes";
  return "Buenas noches";
}
