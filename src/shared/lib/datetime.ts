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

/** Días entre dos fechas locales "AAAA-MM-DD". */
function daysBetween(from: string, to: string): number {
  const [a, b] = [from, to].map((d) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10))));
  return Math.round((b - a) / 86_400_000);
}

/** "hoy", "ayer", "hace 5 días" o "el 3 de nov" para un instante, visto desde la fecha local `today`. */
export function formatRelativeDays(instant: string, today: string, timeZone: string): string {
  const date = new Date(instant);
  const p = partsIn(date, timeZone);
  const days = daysBetween(`${p.year}-${pad(p.month)}-${pad(p.day)}`, today);
  if (days <= 0) return "hoy";
  if (days === 1) return "ayer";
  if (days < 30) return `hace ${days} días`;
  const month = new Intl.DateTimeFormat("es-MX", { timeZone, month: "short" }).format(date).replace(".", "");
  return `el ${p.day} de ${month}`;
}
