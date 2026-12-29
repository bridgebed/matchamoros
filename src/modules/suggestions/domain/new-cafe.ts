import { z } from "zod";
import { normalizeInstagram } from "@/modules/cafes/domain";
import { hasNoLinks, NO_LINKS } from "./suggestion";

export const MAX_NEW_CAFE_TEXT = 80;

const shortText = (missing: string) =>
  z
    .string()
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(2, missing).max(MAX_NEW_CAFE_TEXT, `Máximo ${MAX_NEW_CAFE_TEXT} letras`).refine(hasNoLinks, NO_LINKS));

/** Cafetería que falta en el directorio; la base repite estas reglas (`suggest_cafe`). */
export const newCafeSchema = z.object({
  name: shortText("Escribe cómo se llama"),
  area: shortText("Escribe por dónde está"),
  instagram: z
    .string()
    .transform(normalizeInstagram)
    .pipe(z.string().regex(/^[a-z0-9._]{0,30}$/i, "Escribe solo su usuario, como @cafeteria"))
    .transform((v) => v || null),
});

export type NewCafeInput = z.input<typeof newCafeSchema>;
export type NewCafe = z.output<typeof newCafeSchema>;

/** Cafetería sugerida sin revisar, como la ve el administrador. */
export interface SuggestedCafe extends NewCafe {
  id: string;
  createdAt: string;
}

/** Abre el alta con lo que ya se sabe. */
export function createHref({ name, area, instagram }: NewCafe): string {
  const params = new URLSearchParams({ nombre: name, zona: area });
  if (instagram) params.set("instagram", instagram);
  return `/diario/cafeterias/nueva?${params}`;
}
