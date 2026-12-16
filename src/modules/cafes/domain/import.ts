import { z } from "zod";
import { DEFAULT_CENTER } from "@/shared/lib/config";
import { cafeInputSchema, type CafeInput } from "./schemas";
import { slugify } from "./slug";

/** Formato que acepta la importación (el que se le pidió a Duet). Todo menos el nombre es opcional. */
const importRowSchema = z.object({
  name: z.string().trim().min(1),
  address: z.string().nullish(),
  neighborhood: z.string().nullish(),
  city: z.string().nullish(),
  lat: z.number().min(-90).max(90).nullish(),
  lng: z.number().min(-180).max(180).nullish(),
  instagram: z.string().nullish(),
  phone: z.string().nullish(),
  website: z.string().nullish(),
  price_level: z.number().int().min(1).max(4).nullish(),
  notes: z.string().nullish(),
});

export type ImportRow = z.infer<typeof importRowSchema>;

export const LOCATION_PENDING_NOTE = "📍 Ubicación pendiente: márcala en el mapa.";

export type ImportPlanItem =
  | { action: "create"; name: string; input: CafeInput; warnings: string[] }
  | { action: "skip"; name: string; reason: string };

export interface ImportOptions {
  /** Publicar en el directorio las que tienen ubicación y siguen abiertas. */
  publishReady: boolean;
}

const CLOSED = /cerrad[oa] permanentemente|ya no existe/i;
const TEMP_CLOSED = /temporalmente cerrad[oa]|cerrad[oa] temporalmente/i;
const US_CITY = /,\s*([^,]+?),\s*TX\b/i;

function statusFrom(notes: string | null | undefined): CafeInput["status"] {
  if (notes && CLOSED.test(notes)) return "closed";
  if (notes && TEMP_CLOSED.test(notes)) return "temporarily_closed";
  return "active";
}

const clean = (v: string | null | undefined) => {
  const t = v?.trim();
  return t ? t : null;
};

/** Deja solo el usuario de Instagram: "@pilea", "instagram.com/pilea/" → "pilea". */
export function normalizeInstagram(value: string | null | undefined): string | null {
  const t = clean(value);
  if (!t) return null;
  return t.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, "") || null;
}

function toCafeInput(row: ImportRow, options: ImportOptions): { input: CafeInput; warnings: string[] } {
  const warnings: string[] = [];
  const hasLocation = typeof row.lat === "number" && typeof row.lng === "number";
  const status = statusFrom(row.notes);
  const city = clean(row.city) ?? row.address?.match(US_CITY)?.[1]?.trim() ?? "Matamoros";

  if (!hasLocation) warnings.push("Sin ubicación: se crea oculta");
  if (status === "closed") warnings.push("Cerrada definitivamente");
  if (status === "temporarily_closed") warnings.push("Cerrada temporalmente");
  if (city !== "Matamoros") warnings.push(`En ${city}`);

  let website = clean(row.website);
  if (website && !z.url().safeParse(website).success) {
    warnings.push("Sitio web inválido, se omitió");
    website = null;
  }

  const description = [clean(row.notes), hasLocation ? null : LOCATION_PENDING_NOTE].filter(Boolean).join("\n\n");

  const parsed = cafeInputSchema.parse({
    name: row.name,
    description: description.slice(0, 1000),
    address: clean(row.address)?.slice(0, 200) ?? null,
    neighborhood: clean(row.neighborhood)?.slice(0, 80) ?? null,
    city,
    phone: clean(row.phone)?.slice(0, 30) ?? null,
    instagram: normalizeInstagram(row.instagram)?.slice(0, 60) ?? null,
    website,
    priceLevel: row.price_level ?? null,
    status,
    isPublished: options.publishReady && hasLocation && status === "active",
    lat: hasLocation ? row.lat : DEFAULT_CENTER.lat,
    lng: hasLocation ? row.lng : DEFAULT_CENTER.lng,
  });
  return { input: parsed, warnings };
}

/** Lee el texto pegado. Acepta un arreglo o {"cafes": [...]}, y tolera ```json alrededor. */
export function parseImportText(text: string): { rows: unknown[] } | { error: string } {
  const stripped = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  if (!stripped) return { error: "Pega el JSON con tus cafeterías." };
  let data: unknown;
  try {
    data = JSON.parse(stripped);
  } catch (e) {
    return { error: `No es un JSON válido: ${e instanceof Error ? e.message : "revisa el texto"}` };
  }
  const rows = Array.isArray(data) ? data : (data as { cafes?: unknown })?.cafes;
  if (!Array.isArray(rows)) return { error: "Se esperaba una lista de cafeterías entre [ y ]." };
  if (rows.length > 300) return { error: "Son demasiadas de una vez (máximo 300)." };
  return { rows };
}

/**
 * Decide qué crear y qué saltar, sin tocar la base de datos (función pura).
 * Una cafetería se salta si su nombre ya existe (mismo slug) en el catálogo o antes en la lista.
 */
export function planImport(rows: unknown[], existingSlugs: Iterable<string>, options: ImportOptions): ImportPlanItem[] {
  const taken = new Set(existingSlugs);
  return rows.map((raw, i) => {
    const row = importRowSchema.safeParse(raw);
    const fallbackName =
      typeof (raw as { name?: unknown })?.name === "string" ? String((raw as { name: string }).name) : `Fila ${i + 1}`;
    if (!row.success) {
      const issue = row.error.issues[0];
      return { action: "skip", name: fallbackName, reason: `Dato inválido en "${issue.path.join(".")}"` };
    }
    const slug = slugify(row.data.name);
    if (!slug) return { action: "skip", name: row.data.name, reason: "El nombre no tiene letras ni números" };
    if (taken.has(slug)) return { action: "skip", name: row.data.name, reason: "Ya existe en tu catálogo" };
    taken.add(slug);
    try {
      const { input, warnings } = toCafeInput(row.data, options);
      return { action: "create", name: row.data.name, input, warnings };
    } catch {
      return { action: "skip", name: row.data.name, reason: "No se pudo interpretar" };
    }
  });
}
