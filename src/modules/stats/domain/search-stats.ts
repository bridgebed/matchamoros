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
