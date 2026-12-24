/** Reglas de los catálogos que se administran desde el panel. Dominio puro. */
import { z } from "zod";
import { slugify } from "@/modules/cafes/domain";
import { HAPPENING_COLORS, WHEN_MODES, type HappeningKind } from "@/modules/happenings/domain";
import { groupBy } from "@/shared/lib/collections";
import { normalizeText } from "@/shared/lib/text";

export const CATALOG_KINDS = ["attributes", "categories", "happeningKinds", "dimensions", "moods"] as const;
export type CatalogKind = (typeof CATALOG_KINDS)[number];

interface CatalogEntry {
  key: string;
  label: string;
  /** Cuántos registros lo usan (cafeterías, productos, eventos o visitas). */
  uses: number;
}

export interface AttributeEntry extends CatalogEntry {
  group: string;
  type: "boolean" | "enum" | "number" | "text";
  options: string[];
  icon: string | null;
  isVisible: boolean;
}

export interface CategoryEntry extends CatalogEntry {
  parentKey: string | null;
}

export type HappeningKindEntry = CatalogEntry & HappeningKind;

export type DimensionEntry = CatalogEntry;

export interface MoodEntry extends CatalogEntry {
  emoji: string;
}

export interface Catalogs {
  attributes: AttributeEntry[];
  categories: CategoryEntry[];
  happeningKinds: HappeningKindEntry[];
  dimensions: DimensionEntry[];
  moods: MoodEntry[];
}

export const keySchema = z.string().regex(/^[a-z][a-z0-9_]*$/, "Identificador inválido");
/** Sin clave es un registro nuevo: la clave se genera del nombre y ya no cambia. */
const base = { key: keySchema.optional(), label: z.string().trim().min(1, "Ponle nombre").max(60, "Máximo 60 letras") };

export const attributeInputSchema = z
  .object({
    ...base,
    group: z.string().trim().min(1, "Elige un grupo").max(40),
    type: z.enum(["boolean", "enum", "number", "text"]),
    options: z.array(z.string().trim().min(1).max(30, "Cada opción, máximo 30 letras")).max(8, "Máximo 8 opciones").default([]),
    icon: z.string().max(30).nullable().default(null),
    isVisible: z.boolean().default(true),
  })
  .refine((v) => v.type !== "enum" || v.options.length >= 2, { message: "Pon al menos dos opciones", path: ["options"] })
  .refine((v) => new Set(v.options.map((o) => o.toLowerCase())).size === v.options.length, {
    message: "Hay opciones repetidas",
    path: ["options"],
  });

export const categoryInputSchema = z.object({ ...base, parentKey: keySchema.nullable() });
export const happeningKindInputSchema = z.object({
  ...base,
  hint: z.string().trim().max(40, "Máximo 40 letras").nullable().default(null).transform((v) => v || null),
  icon: z.string().max(30).nullable().default(null),
  color: z.enum(HAPPENING_COLORS),
  defaultWhen: z.enum(WHEN_MODES),
  hook: z.string().trim().min(1, "Pon la frase").max(24, "Máximo 24 letras"),
});
export const dimensionInputSchema = z.object(base);
export const moodInputSchema = z.object({
  ...base,
  emoji: z.string().trim().max(16, "Pon solo un emoji").regex(/\p{Extended_Pictographic}/u, "Pon un emoji"),
});

export type AttributeInput = z.output<typeof attributeInputSchema>;
export type CategoryInput = z.output<typeof categoryInputSchema>;
export type HappeningKindInput = z.output<typeof happeningKindInputSchema>;
export type MoodInput = z.output<typeof moodInputSchema>;
export type DimensionInput = z.output<typeof dimensionInputSchema>;

/** Otro registro con el mismo nombre, sin fijarse en acentos ni mayúsculas. */
export const findSameLabel = <T extends { key: string; label: string }>(items: readonly T[], label: string, key?: string): T | undefined =>
  items.find((i) => i.key !== key && normalizeText(i.label) === normalizeText(label));

/** "Música en vivo" → "musica_en_vivo"; si ya existe, "musica_en_vivo_2". */
export function newKey(label: string, taken: readonly string[]): string {
  const slug = slugify(label).replaceAll("-", "_");
  const root = /^[a-z]/.test(slug) ? slug : `c_${slug}`.replace(/_+$/, "");
  let key = root;
  for (let n = 2; taken.includes(key); n++) key = `${root}_${n}`;
  return key;
}

/** Características juntas por grupo, en el orden en que aparece cada grupo. */
export const orderedAttributes = <T extends { group: string }>(items: readonly T[]): T[] =>
  groupBy(items, (a) => a.group).flatMap(([, group]) => group);

/** Cada grupo principal seguido de sus categorías. */
export const orderedCategories = <T extends { key: string; parentKey: string | null }>(items: readonly T[]): T[] =>
  items.filter((c) => c.parentKey === null).flatMap((root) => [root, ...items.filter((c) => c.parentKey === root.key)]);

/** Intercambia `key` con su vecino dentro de `siblings`, sin mover lo demás. */
export function moveKey(order: readonly string[], siblings: readonly string[], key: string, step: -1 | 1): string[] {
  const inOrder = order.filter((k) => siblings.includes(k));
  const neighbor = inOrder[inOrder.indexOf(key) + step];
  if (!inOrder.includes(key) || neighbor === undefined) return [...order];
  return order.map((k) => (k === key ? neighbor : k === neighbor ? key : k));
}

/** Acomoda `items` según `order`; lo que no viene en la lista (alguien lo acaba de crear) queda al final. */
export function sortByKeys<T extends { key: string }>(items: readonly T[], order: readonly string[]): T[] {
  const position = new Map(order.map((k, i) => [k, i]));
  return [...items].sort((a, b) => (position.get(a.key) ?? order.length) - (position.get(b.key) ?? order.length));
}
