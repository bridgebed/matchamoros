import { APP_TIME_ZONE } from "@/shared/lib/config";
import { MOODS, WEATHERS } from "../domain/schemas";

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

/** "2026-12" → "diciembre de 2026" */
export const formatMonthKey = (key: string) => monthFormat.format(new Date(`${key}-15T12:00:00Z`));

export const formatMxn = (n: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 2 }).format(n);

export const cups = (score: number) => "☕".repeat(Math.round(score));

export const moodLabel = (key: string | null) => {
  const m = MOODS.find((x) => x.key === key);
  return m ? `${m.emoji} ${m.label}` : key;
};

export const weatherLabel = (key: string | null) => {
  const w = WEATHERS.find((x) => x.key === key);
  return w ? `${w.emoji} ${w.label}` : key;
};
