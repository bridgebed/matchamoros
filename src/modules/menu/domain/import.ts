import { z } from "zod";
import { parseJsonList } from "@/shared/lib/json-import";
import { formatMxn } from "@/shared/lib/money";
import { normalizeText } from "@/shared/lib/text";
import { menuItemInputSchema, type MenuItemInput } from "./schemas";

/** Formato que acepta la importación de menú (el que se le pide a Duet). */
const priceSchema = z.object({
  size: z.string().nullish(),
  price: z.union([z.number(), z.string()]),
});

const rowSchema = z.object({
  name: z.string().trim().min(1),
  category: z.string().nullish(),
  description: z.string().nullish(),
  tags: z.array(z.string()).nullish(),
  price: z.union([z.number(), z.string()]).nullish(),
  prices: z.array(priceSchema).nullish(),
});

export interface ImportCategory {
  key: string;
  label: string;
  parentKey: string | null;
}

export interface ExistingMenuItem {
  id: string;
  name: string;
  categoryKey: string;
  description: string | null;
  tags: string[];
  isAvailable: boolean;
  availableFrom: string | null;
  availableUntil: string | null;
  prices: { sizeLabel: string; priceMxn: number }[];
}

export type MenuPlanItem =
  | { action: "create"; name: string; input: MenuItemInput; warnings: string[] }
  | { action: "update"; name: string; input: MenuItemInput; changes: string[] }
  | { action: "skip"; name: string; reason: string };

/** Palabras que ayudan a ubicar la categoría cuando no viene la clave exacta. */
const CATEGORY_HINTS: [RegExp, string][] = [
  [/matcha|\bte\b|chai|tisana|infusion/, "te_matcha"],
  [/frio|frapp|cold|helad|iced|smoothie|malteada/, "frias"],
  [/v60|chemex|prensa|filtrad|metodo|aeropress|sifon|goteo/, "filtrado"],
  [/espresso|latte|capuch|cappu|americano|cortado|flat white|mocha|moka|macchiato|cafe/, "espresso"],
  [/postre|pastel|pan\b|galleta|rol|cookie|brownie|pay|crepa dulce|dona|cheesecake|croissant|concha/, "postres"],
  [/comida|salad|sandwich|panini|chilaquil|bagel|toast|ensalada|wrap|desayuno|huevo|enchilada|baguette/, "salado"],
  [/bebida|refresco|soda|jugo|limonada|chocolate|horchata/, "otras_bebidas"],
];

function resolveCategory(
  category: string | null | undefined,
  name: string,
  categories: ImportCategory[],
): { key: string; guessed: boolean } | null {
  const leafs = categories.filter((c) => c.parentKey !== null);
  if (category) {
    const n = normalizeText(category);
    const exact = leafs.find((c) => c.key === n || normalizeText(c.label) === n);
    if (exact) return { key: exact.key, guessed: false };
  }
  // Primero lo que dijo la categoría, luego el nombre del producto.
  for (const text of [category, name]) {
    if (!text) continue;
    const n = normalizeText(text);
    const hint = CATEGORY_HINTS.find(([re]) => re.test(n));
    if (hint && leafs.some((c) => c.key === hint[1])) return { key: hint[1], guessed: true };
  }
  return null;
}

const toNumber = (v: number | string) => (typeof v === "number" ? v : Number(v.replace(/[$,\s]|mxn/gi, "")));

function toPrices(row: z.infer<typeof rowSchema>): { sizeLabel: string; priceMxn: number }[] {
  const raw = row.prices?.length ? row.prices : row.price != null ? [{ size: null, price: row.price }] : [];
  const seen = new Set<string>();
  return raw.flatMap((p) => {
    const priceMxn = toNumber(p.price);
    const sizeLabel = p.size?.trim() || "Único";
    if (!Number.isFinite(priceMxn) || priceMxn < 0 || seen.has(sizeLabel.toLowerCase())) return [];
    seen.add(sizeLabel.toLowerCase());
    return [{ sizeLabel: sizeLabel.slice(0, 40), priceMxn: Math.round(priceMxn * 100) / 100 }];
  });
}

/** ¿Todos los precios importados ya están igual en el menú? */
const pricesUnchanged = (current: ExistingMenuItem["prices"], next: MenuItemInput["prices"]) =>
  next.every((p) => current.some((c) => c.sizeLabel === p.sizeLabel && c.priceMxn === p.priceMxn));

export function parseMenuImportText(text: string) {
  return parseJsonList(text, "menu", 200);
}

/**
 * Decide qué productos crear, cuáles actualizar (solo precios) y cuáles saltar.
 * Un producto ya existe si su nombre coincide sin acentos ni mayúsculas.
 */
export function planMenuImport(rows: unknown[], existing: ExistingMenuItem[], categories: ImportCategory[]): MenuPlanItem[] {
  const byName = new Map(existing.map((i) => [normalizeText(i.name), i]));
  const seen = new Set<string>();

  return rows.map((raw, i) => {
    const parsed = rowSchema.safeParse(raw);
    const fallbackName = typeof (raw as { name?: unknown })?.name === "string" ? String((raw as { name: string }).name) : `Fila ${i + 1}`;
    if (!parsed.success) return { action: "skip", name: fallbackName, reason: `Dato inválido en "${parsed.error.issues[0].path.join(".")}"` };

    const row = parsed.data;
    const key = normalizeText(row.name);
    if (seen.has(key)) return { action: "skip", name: row.name, reason: "Repetido en la lista" };
    seen.add(key);
    const prices = toPrices(row);
    const current = byName.get(key);

    if (current) {
      if (prices.length === 0 || pricesUnchanged(current.prices, prices)) {
        return { action: "skip", name: row.name, reason: "Ya está en el menú, sin cambios de precio" };
      }
      // Las presentaciones que no vienen en la lista se conservan.
      const kept = current.prices.filter((c) => !prices.some((p) => p.sizeLabel === c.sizeLabel));
      const input = menuItemInputSchema.safeParse({ ...current, prices: [...prices, ...kept].slice(0, 6) });
      if (!input.success) return { action: "skip", name: current.name, reason: input.error.issues[0].message };
      return {
        action: "update",
        name: current.name,
        input: input.data,
        changes: prices.filter((p) => !current.prices.some((c) => c.sizeLabel === p.sizeLabel && c.priceMxn === p.priceMxn)).map((p) => {
          const before = current.prices.find((c) => c.sizeLabel === p.sizeLabel);
          return before ? `${p.sizeLabel}: ${formatMxn(before.priceMxn)} → ${formatMxn(p.priceMxn)}` : `Nuevo ${p.sizeLabel}: ${formatMxn(p.priceMxn)}`;
        }),
      };
    }

    const category = resolveCategory(row.category, row.name, categories);
    if (!category) return { action: "skip", name: row.name, reason: "No supe en qué categoría va" };

    const warnings: string[] = [];
    if (category.guessed) warnings.push(`Categoría deducida: ${categories.find((c) => c.key === category.key)?.label}`);
    if (prices.length === 0) warnings.push("Sin precio");

    const input = menuItemInputSchema.safeParse({
      categoryKey: category.key,
      name: row.name,
      description: row.description?.trim().slice(0, 500) || null,
      tags: (row.tags ?? []).map((t) => t.trim().slice(0, 30)).filter(Boolean).slice(0, 10),
      prices: prices.slice(0, 6),
    });
    if (!input.success) return { action: "skip", name: row.name, reason: input.error.issues[0].message };
    return { action: "create", name: row.name, input: input.data, warnings };
  });
}

/** Texto para pedirle a Duet (u otra IA) el menú de una foto en el formato que entiende el importador. */
export function menuImportPrompt(categories: ImportCategory[]): string {
  const keys = categories
    .filter((c) => c.parentKey !== null)
    .map((c) => `${c.key} (${c.label})`)
    .join(", ");
  return [
    "Convierte el menú de esta foto a JSON. Responde solo con el JSON, sin texto extra.",
    "Debe ser un arreglo de objetos con esta forma:",
    '{"name": "Latte", "category": "espresso", "description": null, "tags": [], "prices": [{"size": "Chico", "price": 55}, {"size": "Grande", "price": 65}]}',
    `- category: usa una de estas claves: ${keys}.`,
    '- prices: un objeto por tamaño; si solo hay un precio usa "size": "Único". El precio es número en pesos, sin "$".',
    "- tags: palabras cortas útiles (ej. avena, sin azúcar, vegano). Si no hay, [].",
    "- description: solo si el menú la trae; si no, null.",
    "- No inventes productos ni precios. Si un precio no se lee, deja prices vacío.",
  ].join("\n");
}
