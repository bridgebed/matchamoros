import { APP_TIME_ZONE } from "@/shared/lib/config";
import type { Mood } from "../data/visit-repository";
import { isAlone } from "@/modules/badges/domain";
import { WEATHERS } from "../domain/schemas";

const dateFormat = new Intl.DateTimeFormat("es-MX", {
  timeZone: APP_TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

const monthFormat = new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", month: "long", year: "numeric" });

export const formatVisitDate = (iso: string) => dateFormat.format(new Date(iso));

const dayFormat = new Intl.DateTimeFormat("es-MX", { timeZone: APP_TIME_ZONE, weekday: "short", day: "numeric" });

/** Para la etiqueta de fecha de la tarjeta: { weekday: "mié", day: "16" }. */
export function visitDay(iso: string) {
  const parts = dayFormat.formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { weekday: get("weekday").replace(".", ""), day: get("day") };
}

/** "2026-12" → "diciembre de 2026" */
export const formatMonthKey = (key: string) => monthFormat.format(new Date(`${key}-15T12:00:00Z`));

export const formatMxn = (n: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 2 }).format(n);

/** "Solo" se guarda como cualquier compañía, pero no se lee "con Solo". */
export const companionsLabel = (companions: string) => (isAlone(companions) ? "Por tu cuenta" : `Con ${companions}`);

export const moodLabel = (mood: Mood) => `${mood.emoji} ${mood.label}`;

export const weatherLabel = (key: string | null) => {
  const w = WEATHERS.find((x) => x.key === key);
  return w ? `${w.emoji} ${w.label}` : key;
};
