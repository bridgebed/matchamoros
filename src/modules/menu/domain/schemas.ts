import { z } from "zod";

const optionalDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida")
  .or(z.literal(""))
  .nullable()
  .default(null)
  .transform((v) => (v ? v : null));

export const priceInputSchema = z.object({
  sizeLabel: z.string().trim().min(1, "Pon la presentación").max(40).default("Único"),
  priceMxn: z.coerce.number().min(0, "El precio no puede ser negativo").max(100000),
});

export const menuItemInputSchema = z
  .object({
    id: z.uuid().optional(),
    categoryKey: z.string().min(1, "Elige una categoría"),
    name: z.string().trim().min(1, "Ponle nombre").max(120),
    description: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .default(null)
      .transform((v) => (v ? v : null)),
    tags: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
    isAvailable: z.boolean().default(true),
    availableFrom: optionalDate,
    availableUntil: optionalDate,
    prices: z.array(priceInputSchema).max(6).default([]),
  })
  .refine((v) => !v.availableFrom || !v.availableUntil || v.availableUntil >= v.availableFrom, {
    message: "La fecha final debe ser posterior a la inicial",
    path: ["availableUntil"],
  })
  .refine((v) => new Set(v.prices.map((p) => p.sizeLabel.toLowerCase())).size === v.prices.length, {
    message: "Hay presentaciones repetidas",
    path: ["prices"],
  });

export type MenuItemInput = z.output<typeof menuItemInputSchema>;
export type PriceInput = z.output<typeof priceInputSchema>;

export interface CurrentPrice {
  sizeLabel: string;
  priceMxn: number;
}

/**
 * Decide qué precios hay que registrar como nuevos (historial) y qué
 * presentaciones se quitaron. Un precio igual al vigente no genera fila.
 */
export function diffPrices(current: readonly CurrentPrice[], next: readonly PriceInput[]) {
  const byLabel = new Map(current.map((p) => [p.sizeLabel, p.priceMxn]));
  const toInsert = next.filter((p) => byLabel.get(p.sizeLabel) !== p.priceMxn);
  const nextLabels = new Set(next.map((p) => p.sizeLabel));
  const toRemove = current.filter((p) => !nextLabels.has(p.sizeLabel)).map((p) => p.sizeLabel);
  return { toInsert, toRemove };
}
