import { z } from "zod";
import { fromLocalInputValue, isLocalInputValue } from "@/shared/lib/datetime";

/** Ánimos sugeridos; se guardan como texto para poder agregar más sin migrar. */
export const MOODS = [
  { key: "feliz", label: "Feliz", emoji: "😊" },
  { key: "tranquilo", label: "Tranquilo", emoji: "😌" },
  { key: "productivo", label: "Productivo", emoji: "💻" },
  { key: "social", label: "Social", emoji: "🗣️" },
  { key: "inspirado", label: "Inspirado", emoji: "✨" },
  { key: "cansado", label: "Cansado", emoji: "🥱" },
] as const;

export const WEATHERS = [
  { key: "soleado", label: "Soleado", emoji: "☀️" },
  { key: "nublado", label: "Nublado", emoji: "☁️" },
  { key: "lluvia", label: "Lluvia", emoji: "🌧️" },
  { key: "calor", label: "Calor", emoji: "🥵" },
  { key: "frio", label: "Frío", emoji: "🧣" },
] as const;

export const TASTING_SCALES = [
  { key: "acidity", label: "Acidez" },
  { key: "body", label: "Cuerpo" },
  { key: "sweetness", label: "Dulzor" },
] as const;

const emptyToNull = (v: unknown) => (v === "" || v === undefined ? null : v);

const optionalText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.trim() : v),
    z.string().max(max).nullable().optional().transform((v) => (v ? v : null)),
  );

const score = z.coerce.number().int().min(1, "De 1 a 5").max(5, "De 1 a 5");
const optionalScale = z.preprocess(emptyToNull, z.coerce.number().int().min(1).max(5).nullable()).default(null);

export const tastingInputSchema = z
  .object({
    menuItemId: z.preprocess(emptyToNull, z.uuid().nullable()).default(null),
    freeName: optionalText(120),
    score,
    acidity: optionalScale,
    body: optionalScale,
    sweetness: optionalScale,
    flavorNotes: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
    wouldOrderAgain: z.boolean().nullable().default(null),
    notes: optionalText(2000),
  })
  .refine((t) => t.menuItemId !== null || t.freeName !== null, {
    message: "Elige un producto del menú o escribe qué probaste",
    path: ["freeName"],
  });

export type TastingInput = z.output<typeof tastingInputSchema>;

/** Visita tal como la captura el formulario (hora local del celular). */
export const visitInputSchema = z.object({
  id: z.uuid(),
  cafeId: z.uuid("Elige la cafetería"),
  visitedAt: z.string().refine(isLocalInputValue, "Fecha inválida"),
  companions: optionalText(200),
  mood: optionalText(40),
  weather: optionalText(40),
  spentMxn: z.preprocess(emptyToNull, z.coerce.number().min(0, "No puede ser negativo").max(100000).nullable()).default(null),
  notes: optionalText(5000),
  ratings: z.record(z.string().regex(/^[a-z][a-z0-9_]*$/), score).default({}),
  tastings: z.array(tastingInputSchema).max(30).default([]),
});

export type VisitInput = z.output<typeof visitInputSchema>;
export type VisitDraftInput = z.input<typeof visitInputSchema>;

/** Argumentos de la función save_visit de la base de datos (una sola llamada atómica). */
export function toSaveVisitArgs(input: VisitInput, timeZone: string) {
  return {
    p_visit: {
      id: input.id,
      cafe_id: input.cafeId,
      visited_at: fromLocalInputValue(input.visitedAt, timeZone).toISOString(),
      companions: input.companions,
      mood: input.mood,
      weather: input.weather,
      spent_mxn: input.spentMxn,
      notes: input.notes,
    },
    p_ratings: Object.entries(input.ratings).map(([dimension_key, s]) => ({ dimension_key, score: s })),
    p_tastings: input.tastings.map((t) => ({
      menu_item_id: t.menuItemId,
      free_name: t.freeName,
      score: t.score,
      acidity: t.acidity,
      body: t.body,
      sweetness: t.sweetness,
      flavor_notes: t.flavorNotes,
      would_order_again: t.wouldOrderAgain,
      notes: t.notes,
    })),
  };
}
