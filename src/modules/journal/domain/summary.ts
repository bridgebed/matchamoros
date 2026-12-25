/** Cálculos puros sobre visitas (sin base de datos), reutilizables en diario y directorio. */
import type { BadgeVisit } from "@/modules/badges/domain";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { formatRelativeDays } from "@/shared/lib/datetime";
import { plural } from "@/shared/lib/text";

export interface RatedVisit {
  visitedAt: string;
  ratings: Record<string, number>;
  tastings: { score: number }[];
}

const average = (values: number[]) =>
  values.length === 0 ? null : Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;

/** Calificación general de una visita: promedio de sus dimensiones. */
export function visitScore(visit: Pick<RatedVisit, "ratings">): number | null {
  return average(Object.values(visit.ratings));
}

/** Lo que opinan las personas del diario sobre una cafetería, sin decir quién. */
export interface CafeRating {
  /** De 1 a 5, con un decimal. */
  average: number;
  /** Cada persona cuenta una vez, sin importar sus visitas. */
  people: number;
}

export interface CafeJournalSummary {
  visits: number;
  lastVisitAt: string | null;
  averageVisitScore: number | null;
  averageTastingScore: number | null;
}

/** Resumen de tus visitas a una cafetería (base del futuro cafe_curator_score). */
export function summarizeVisits(visits: RatedVisit[]): CafeJournalSummary {
  const scores = visits.map(visitScore).filter((s): s is number => s !== null);
  return {
    visits: visits.length,
    lastVisitAt: visits.reduce<string | null>((latest, v) => (latest === null || v.visitedAt > latest ? v.visitedAt : latest), null),
    averageVisitScore: average(scores),
    averageTastingScore: average(visits.flatMap((v) => v.tastings.map((t) => t.score))),
  };
}

/** Lo que mejor calificaste en promedio (empate: lo que más veces pediste). */
export function favoriteTasting(visits: { tastings: { name: string; score: number }[] }[]): string | null {
  const scores = new Map<string, number[]>();
  for (const t of visits.flatMap((v) => v.tastings)) scores.set(t.name, [...(scores.get(t.name) ?? []), t.score]);
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  const [best] = [...scores].sort(([, a], [, b]) => mean(b) - mean(a) || b.length - a.length);
  return best?.[0] ?? null;
}

/** Lo que las insignias cuentan de cada visita. `covers` trae las que tienen foto. */
export function toBadgeVisits(visits: readonly Omit<BadgeVisit, "hasPhoto">[], covers: Readonly<Record<string, string>>): BadgeVisit[] {
  return visits.map(({ id, cafeId, cafeName, visitedAt, companions, notes, tastings }) => ({
    id,
    cafeId,
    cafeName,
    visitedAt,
    companions,
    notes,
    hasPhoto: id in covers,
    tastings: tastings.map(({ name }) => ({ name })),
  }));
}

export interface PassportStamp {
  cafeId: string;
  cafeName: string;
}

/** Un sello por cafetería visitada, de la visita más reciente a la más antigua. */
export function passportStamps(visits: { cafeId: string; cafeName: string; visitedAt: string }[]): PassportStamp[] {
  const sorted = [...visits].sort((a, b) => (a.visitedAt < b.visitedAt ? 1 : a.visitedAt > b.visitedAt ? -1 : 0));
  const seen = new Set<string>();
  const stamps: PassportStamp[] = [];
  for (const v of sorted) {
    if (seen.has(v.cafeId)) continue;
    seen.add(v.cafeId);
    stamps.push({ cafeId: v.cafeId, cafeName: v.cafeName });
  }
  return stamps;
}

/** Con quién has ido últimamente, sin repetir. */
export function recentCompanions(visits: readonly { companions: string | null }[], limit = 4): string[] {
  return [...new Set(visits.map((v) => v.companions?.trim()).filter((c): c is string => Boolean(c)))].slice(0, limit);
}

/** Separa "chocolate, nuez; caramelo" en notas limpias y sin repetir. */
export function parseFlavorNotes(text: string): string[] {
  const seen = new Set<string>();
  return text
    .split(/[,;\n]/)
    .map((n) => n.trim().toLowerCase())
    .filter((n) => n.length > 0 && !seen.has(n) && seen.add(n))
    .slice(0, 12);
}

/** "3 visitas · la última hace 5 días", visto desde la fecha local `today`; `null` si no hay. */
export function describeVisits(visits: readonly { visitedAt: string }[], today: string): string | null {
  const last = visits.map((v) => v.visitedAt).sort().at(-1);
  return last ? `${plural(visits.length, "visita", "visitas")} · la última ${formatRelativeDays(last, today, APP_TIME_ZONE)}` : null;
}
