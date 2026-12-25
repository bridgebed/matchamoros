import { z } from "zod";
import { includes, type Plan } from "@/modules/plans/domain";
import { joinDots } from "@/shared/lib/text";
import { cafePageSchema, DEFAULT_PAGE, storedPageSchema } from "./page";

/** Colores de la ficha. Sus tonos están en `globals.css` (`[data-cafe-color]`), elegidos para que el texto se lea bien. */
export const CAFE_COLORS = [
  { key: "bosque", label: "Bosque" },
  { key: "terracota", label: "Terracota" },
  { key: "cielo", label: "Cielo" },
  { key: "grano", label: "Grano" },
  { key: "matcha", label: "Matcha" },
  { key: "ciruela", label: "Ciruela" },
  { key: "mostaza", label: "Mostaza" },
  { key: "noche", label: "Noche" },
] as const;
export type CafeColor = (typeof CAFE_COLORS)[number]["key"];

/** Dibujo que representa a la cafetería mientras no tenga logotipo. */
export const CAFE_SEALS = [
  { key: "bean", label: "Grano" },
  { key: "cup", label: "Taza" },
  { key: "heart", label: "Corazón" },
  { key: "leaf", label: "Hoja" },
  { key: "sun", label: "Sol" },
  { key: "music", label: "Música" },
  { key: "book", label: "Libro" },
  { key: "star", label: "Estrella" },
] as const;
export type CafeSeal = (typeof CAFE_SEALS)[number]["key"];

export const MAX_TAGLINE = 60;
export const MAX_HIGHLIGHTS = 3;

const keysOf = <K extends string>(options: readonly { key: K }[]) => options.map((o) => o.key) as [K, ...K[]];

const fields = {
  color: z.enum(keysOf(CAFE_COLORS)),
  seal: z.enum(keysOf(CAFE_SEALS)),
  tagline: z.string().trim().max(MAX_TAGLINE, `Máximo ${MAX_TAGLINE} letras`),
  /** Claves de características, en el orden en que se muestran. */
  highlights: z.array(z.string().regex(/^[a-z][a-z0-9_]*$/)).max(MAX_HIGHLIGHTS, `Máximo ${MAX_HIGHLIGHTS}`),
  /** Plantilla y bloques de su página (Pro). */
  page: cafePageSchema,
};

/** Para guardar: todo debe ser válido. */
export const cafeStyleSchema = z.object(fields);
export type CafeStyle = z.output<typeof cafeStyleSchema>;

export const DEFAULT_STYLE: CafeStyle = { color: "bosque", seal: "bean", tagline: "", highlights: [], page: DEFAULT_PAGE };

/**
 * Para leer: lo que falte o no se reconozca toma su valor normal, campo por campo.
 * Así se pueden agregar o retirar opciones sin migrar lo ya guardado.
 */
const storedStyleSchema = z.object({
  color: fields.color.catch(DEFAULT_STYLE.color),
  seal: fields.seal.catch(DEFAULT_STYLE.seal),
  tagline: fields.tagline.catch(DEFAULT_STYLE.tagline),
  highlights: fields.highlights.catch(() => []),
  page: storedPageSchema,
});

export function parseStyle(stored: unknown): CafeStyle {
  const result = storedStyleSchema.safeParse(stored);
  return result.success ? result.data : { ...DEFAULT_STYLE };
}

/** Lo que se necesita para pintar una ficha con su estilo. */
export interface CafeBranding extends CafeStyle {
  logoUrl: string | null;
}

export const DEFAULT_BRANDING: CafeBranding = { ...DEFAULT_STYLE, logoUrl: null };

/** Deja solo lo que el nivel incluye; lo demás sale con su valor normal, aunque siga guardado. */
export function limitToPlan(branding: CafeBranding, plan: Pick<Plan, "features">): CafeBranding {
  return {
    logoUrl: includes(plan, "logo") ? branding.logoUrl : DEFAULT_BRANDING.logoUrl,
    color: includes(plan, "color") ? branding.color : DEFAULT_BRANDING.color,
    seal: includes(plan, "seal") ? branding.seal : DEFAULT_BRANDING.seal,
    tagline: includes(plan, "tagline") ? branding.tagline : DEFAULT_BRANDING.tagline,
    highlights: includes(plan, "highlights") ? branding.highlights : DEFAULT_BRANDING.highlights,
    page: includes(plan, "custom_page") ? branding.page : DEFAULT_BRANDING.page,
  };
}

/** "Con logotipo · Bosque · «Café de barrio»" */
export const describeStyle = (style: Pick<CafeBranding, "logoUrl" | "color" | "tagline">) =>
  joinDots([
    style.logoUrl ? "Con logotipo" : "Sin logotipo",
    CAFE_COLORS.find((c) => c.key === style.color)?.label,
    style.tagline ? `«${style.tagline}»` : null,
  ]);

/** Marca o desmarca un destacado, conservando el orden y sin pasar del máximo. */
export function toggleHighlight(current: readonly string[], key: string): string[] {
  if (current.includes(key)) return current.filter((k) => k !== key);
  return current.length >= MAX_HIGHLIGHTS ? [...current] : [...current, key];
}

/** Separa las características en destacadas (en el orden elegido) y las demás. Una que ya no aplica se ignora. */
export function splitHighlights<T extends { key: string }>(items: readonly T[], highlights: readonly string[]): { best: T[]; rest: T[] } {
  const best = highlights.flatMap((key) => items.find((i) => i.key === key) ?? []);
  return { best, rest: items.filter((i) => !best.includes(i)) };
}

/** Carpeta de los archivos de una cafetería en Storage; la base exige la misma. */
export const cafeFolder = (cafeId: string) => `cafe/${cafeId}/`;

export const isLogoPathOf = (cafeId: string, path: string) =>
  path.startsWith(cafeFolder(cafeId)) && /^[a-zA-Z0-9._-]+$/.test(path.slice(cafeFolder(cafeId).length));
