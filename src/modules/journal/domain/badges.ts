/** Insignias, racha y favoritos del diario. Todo se calcula de las visitas; no se guarda nada. */
import { daysBetween, toLocalInputValue } from "@/shared/lib/datetime";

export interface BadgeVisit {
  id: string;
  cafeId: string;
  cafeName: string;
  visitedAt: string;
  companions: string | null;
  notes: string | null;
  spentMxn: number | null;
  tastings: { name: string }[];
}

export interface Badge {
  key: string;
  emoji: string;
  name: string;
  /** Cómo se gana. */
  hint: string;
  goal: number;
  /** Avance, sin pasar de `goal`. */
  count: number;
  earned: boolean;
}

/** Fecha local "AAAA-MM-DD" de una visita. */
export const localDay = (iso: string, timeZone: string) => toLocalInputValue(new Date(iso), timeZone).slice(0, 10);
const localHour = (iso: string, timeZone: string) => Number(toLocalInputValue(new Date(iso), timeZone).slice(11, 13));

/** Ir por tu cuenta no cuenta como compañía. */
export const isAlone = (companions: string | null) => !companions?.trim() || /^sol[oa]$/i.test(companions.trim());

/** Semanas completas, de lunes a domingo, desde un lunes fijo. */
const weekOf = (day: string) => Math.floor(daysBetween("2024-01-01", day) / 7);

/** Semanas seguidas con al menos una visita: la racha viva (cuenta si la última fue esta semana o la pasada) y la mejor. */
export function weekStreak(days: readonly string[], today: string): { current: number; best: number } {
  const weeks = [...new Set(days.map(weekOf))].sort((a, b) => a - b);
  let run = 0;
  let best = 0;
  weeks.forEach((week, i) => {
    run = i > 0 && week === weeks[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  const alive = weeks.length > 0 && weekOf(today) - weeks[weeks.length - 1] <= 1;
  return { current: alive ? run : 0, best };
}

/** La cafetería a la que más vas y cuántas veces. */
export function topCafe(visits: readonly Pick<BadgeVisit, "cafeId" | "cafeName">[]): { cafeId: string; cafeName: string; visits: number } | null {
  const counts = new Map<string, { cafeId: string; cafeName: string; visits: number }>();
  for (const { cafeId, cafeName } of visits) {
    counts.set(cafeId, { cafeId, cafeName, visits: (counts.get(cafeId)?.visits ?? 0) + 1 });
  }
  return [...counts.values()].sort((a, b) => b.visits - a.visits)[0] ?? null;
}

type Rule = Omit<Badge, "count" | "earned"> & { count: (visits: readonly BadgeVisit[], timeZone: string) => number };

const RULES: Rule[] = [
  { key: "primer-sorbo", emoji: "☕", name: "Primer sorbo", hint: "Registra tu primera visita", goal: 1, count: (v) => v.length },
  { key: "trotacafes", emoji: "🧭", name: "Trotacafés", hint: "Conoce 5 cafeterías", goal: 5, count: (v) => new Set(v.map((x) => x.cafeId)).size },
  { key: "de-la-casa", emoji: "🏡", name: "De la casa", hint: "Ve 5 veces a la misma cafetería", goal: 5, count: (v) => topCafe(v)?.visits ?? 0 },
  {
    key: "buen-paladar", emoji: "🍰", name: "Buen paladar", hint: "Prueba 10 cosas distintas", goal: 10,
    count: (v) => new Set(v.flatMap((x) => x.tastings.map((t) => t.name.trim().toLowerCase()))).size,
  },
  { key: "con-el-sol", emoji: "🌅", name: "Con el sol", hint: "3 visitas antes de las 9 a.m.", goal: 3, count: (v, tz) => v.filter((x) => localHour(x.visitedAt, tz) < 9).length },
  { key: "cafe-de-noche", emoji: "🌙", name: "Café de noche", hint: "3 visitas después de las 7 p.m.", goal: 3, count: (v, tz) => v.filter((x) => localHour(x.visitedAt, tz) >= 19).length },
  { key: "en-compania", emoji: "🫶", name: "En compañía", hint: "5 visitas con alguien más", goal: 5, count: (v) => v.filter((x) => !isAlone(x.companions)).length },
  { key: "de-puno-y-letra", emoji: "✍️", name: "De puño y letra", hint: "Escribe notas en 5 visitas", goal: 5, count: (v) => v.filter((x) => x.notes?.trim()).length },
  {
    key: "buena-racha", emoji: "🔥", name: "Buena racha", hint: "4 semanas seguidas con café", goal: 4,
    // La mejor racha no depende de qué día es hoy.
    count: (v, tz) => weekStreak(v.map((x) => localDay(x.visitedAt, tz)), "2024-01-01").best,
  },
  { key: "gran-ruta", emoji: "🗺️", name: "Gran ruta", hint: "Conoce 20 cafeterías", goal: 20, count: (v) => new Set(v.map((x) => x.cafeId)).size },
];

export function journalBadges(visits: readonly BadgeVisit[], timeZone: string): Badge[] {
  return RULES.map((rule) => {
    const count = Math.min(rule.goal, rule.count(visits, timeZone));
    return { ...rule, count, earned: count >= rule.goal };
  });
}

/** Qué se ganó con una visita: el sello de una cafetería nueva y las insignias que completó. */
export function visitRewards(visits: readonly BadgeVisit[], visitId: string, timeZone: string): { newStamp: boolean; badges: Badge[] } {
  const visit = visits.find((v) => v.id === visitId);
  if (!visit) return { newStamp: false, badges: [] };
  const others = visits.filter((v) => v.id !== visitId);
  const before = new Set(journalBadges(others, timeZone).filter((b) => b.earned).map((b) => b.key));
  return {
    newStamp: !others.some((v) => v.cafeId === visit.cafeId),
    badges: journalBadges(visits, timeZone).filter((b) => b.earned && !before.has(b.key)),
  };
}

/** Cuadrícula de un mes "AAAA-MM", de lunes a domingo; `null` son los huecos del principio. */
export function monthGrid(month: string): (string | null)[] {
  const [year, m] = month.split("-").map(Number);
  const first = (new Date(Date.UTC(year, m - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return [...Array<null>(first).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
}

/** "2026-12" y -1 → "2026-11" */
export function shiftMonth(month: string, step: number): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + step, 1)).toISOString().slice(0, 7);
}
