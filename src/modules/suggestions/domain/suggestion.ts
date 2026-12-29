import { z } from "zod";
import type { ProfilePart } from "@/modules/cafes/domain";
import { groupBy } from "@/shared/lib/collections";

/** Sobre qué se puede sugerir; la base acepta los mismos. `part` es la hoja de la ficha donde se corrige y `example`, una ayuda para escribir. */
export const SUGGESTION_TOPICS = [
  { key: "hours", label: "Horario", part: "horario", edit: "Editar el horario", example: "Abren de martes a domingo, de 4 a 10 de la noche" },
  { key: "menu", label: "Menú o precios", part: "menu", edit: "Editar el menú", example: "Ya tienen matcha frío, cuesta 75 pesos" },
  { key: "location", label: "Ubicación", part: "ubicacion", edit: "Editar la ubicación", example: "Se cambiaron a la plaza de enfrente" },
  { key: "contact", label: "Teléfono o redes", part: "contacto", edit: "Editar el contacto", example: "Su Instagram ahora es @..." },
  { key: "closed", label: "Ya cerró", part: "basicos", edit: "Cambiar su estado", example: "Cerró hace un mes" },
  { key: "other", label: "Otra cosa", part: null, edit: "Abrir la ficha", example: "Ya tienen terraza y wifi" },
] as const satisfies readonly { key: string; label: string; part: ProfilePart | null; edit: string; example: string }[];

export type SuggestionTopic = (typeof SUGGESTION_TOPICS)[number]["key"];

export const MAX_SUGGESTION = 300;

/** Las sugerencias las escribe cualquiera: sin enlaces no sirven para anunciarse. */
export const hasNoLinks = (text: string) => !/:\/\/|www\./i.test(text);
export const NO_LINKS = "No se pueden mandar enlaces";

/** Lo que manda la gente; la base repite estas reglas (`suggest_change`). */
export const suggestionSchema = z
  .object({
    topic: z.enum(SUGGESTION_TOPICS.map((t) => t.key), { error: "Elige qué falta o está mal" }),
    message: z
      .string()
      .trim()
      .max(MAX_SUGGESTION, `Máximo ${MAX_SUGGESTION} letras`)
      .refine(hasNoLinks, NO_LINKS),
  })
  .refine((s) => s.topic === "closed" || s.message !== "", { path: ["message"], error: "Cuéntanos qué hay que cambiar" })
  .transform((s) => ({ ...s, message: s.message || null }));

export type SuggestionInput = z.input<typeof suggestionSchema>;
export type NewSuggestion = z.output<typeof suggestionSchema>;

/** "full": ya no caben más por ahora. */
export type SuggestionReceipt = "received" | "full";

/** Invitación a sugerir: si a la ficha le falta el horario o el menú, los pide. */
export function invitation(missing: { hours: boolean; menu: boolean }): string {
  if (missing.hours && missing.menu) return "Aún no tenemos su horario ni su menú. ¿Te los sabes?";
  if (missing.hours) return "Aún no tenemos su horario. ¿Te lo sabes?";
  if (missing.menu) return "Aún no tenemos su menú. ¿Te lo sabes?";
  return "Avísanos si algo cambió o está mal.";
}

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
