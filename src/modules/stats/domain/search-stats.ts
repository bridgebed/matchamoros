import { normalizeText } from "@/shared/lib/text";

/** Lo que se cuenta del buscador: textos sin resultados y filtros usados. La base acepta los mismos (track_search). */
export const SEARCH_EVENTS = ["empty", "filter"] as const;
export type SearchEvent = (typeof SEARCH_EVENTS)[number];

const MIN_LENGTH = 3;
const MAX_LENGTH = 40;
/** Con más números que estos puede ser un teléfono. */
const MAX_DIGITS = 5;

/**
 * El texto como se cuenta (sin acentos, mayúsculas ni espacios de más), o `null` si no se debe
 * guardar: muy corto, muy largo o con algo que parezca correo, enlace o teléfono.
 */
export function toCountableSearch(text: string): string | null {
  const term = normalizeText(text).replace(/\s+/g, " ");
  if (term.length < MIN_LENGTH || term.length > MAX_LENGTH) return null;
  if (/@|:\/\/|www\./.test(term) || term.replace(/\D/g, "").length > MAX_DIGITS) return null;
  return term;
}

/** Cuántas veces se buscó un texto o se usó un filtro en un día. */
export interface DailySearch {
  event: SearchEvent;
  term: string;
  total: number;
}

export interface TermTotal {
  term: string;
  label: string;
  total: number;
}

/** Junta los días, de más a menos veces. */
export function rankTerms(searches: readonly DailySearch[], event: SearchEvent): TermTotal[] {
  const totals = new Map<string, number>();
  for (const s of searches) if (s.event === event) totals.set(s.term, (totals.get(s.term) ?? 0) + s.total);
  return [...totals]
    .map(([term, total]) => ({ term, label: term, total }))
    .sort((a, b) => b.total - a.total || a.term.localeCompare(b.term, "es"));
}

/** Los filtros más usados, con su nombre actual. Se omiten los que ya no existen. */
export const rankFilters = (searches: readonly DailySearch[], filters: readonly { id: string; label: string }[]): TermTotal[] =>
  rankTerms(searches, "filter").flatMap((t) => {
    const filter = filters.find((f) => f.id === t.term);
    return filter ? [{ ...t, label: filter.label }] : [];
  });
