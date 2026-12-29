import type { ProfilePart } from "@/modules/cafes/domain";
import { groupBy } from "@/shared/lib/collections";

/** Sobre qué se puede sugerir; la base acepta los mismos. `part` es la hoja de la ficha donde se corrige. */
export const SUGGESTION_TOPICS = [
  { key: "hours", label: "Horario", part: "horario", edit: "Editar el horario" },
  { key: "menu", label: "Menú o precios", part: "menu", edit: "Editar el menú" },
  { key: "location", label: "Ubicación", part: "ubicacion", edit: "Editar la ubicación" },
  { key: "contact", label: "Teléfono o redes", part: "contacto", edit: "Editar el contacto" },
  { key: "closed", label: "Ya cerró", part: "basicos", edit: "Cambiar su estado" },
  { key: "other", label: "Otra cosa", part: null, edit: "Abrir la ficha" },
] as const satisfies readonly { key: string; label: string; part: ProfilePart | null; edit: string }[];

export type SuggestionTopic = (typeof SUGGESTION_TOPICS)[number]["key"];

/** Cómo queda al revisarla: ya se corrigió la ficha, o no procede. */
export type SuggestionOutcome = "done" | "dismissed";

/** Sugerencia sin revisar, como la ve el administrador. */
export interface Suggestion {
  id: string;
  cafeId: string;
  cafeName: string;
  topic: SuggestionTopic;
  message: string | null;
  createdAt: string;
}

const OTHER = SUGGESTION_TOPICS[SUGGESTION_TOPICS.length - 1];

/** Un tema que esta versión no conoce se trata como "Otra cosa". */
export const topicOf = (key: string) => SUGGESTION_TOPICS.find((t) => t.key === key) ?? OTHER;

/** Abre la ficha en la hoja que hay que corregir y regresa a las sugerencias. */
export function editHref({ cafeId, topic }: Pick<Suggestion, "cafeId" | "topic">): string {
  const { part } = topicOf(topic);
  return `/diario/cafeterias/${cafeId}?desde=sugerencias${part ? `&abre=${part}` : ""}`;
}

/** Juntas por cafetería, en el orden en que vienen. */
export const groupByCafe = (suggestions: readonly Suggestion[]) =>
  groupBy(suggestions, (s) => s.cafeId).map(([cafeId, items]) => ({ cafeId, cafeName: items[0].cafeName, items }));
