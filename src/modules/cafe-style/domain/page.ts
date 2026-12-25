import { z } from "zod";
import { plural } from "@/shared/lib/text";

/** Cómo empieza la página: el resto se arma con bloques. */
export const PAGE_TEMPLATES = [
  { key: "clasica", label: "Clásica", hint: "La de siempre, con foto y tarjeta" },
  { key: "vitrina", label: "Vitrina", hint: "Foto grande con el nombre encima" },
  { key: "cartel", label: "Cartel", hint: "Su color al frente y el logotipo al centro" },
] as const;
export type PageTemplate = (typeof PAGE_TEMPLATES)[number]["key"];

export const PAGE_BACKGROUNDS = [
  { key: "crema", label: "Crema" },
  { key: "color", label: "Su color, suave" },
] as const;
export type PageBackground = (typeof PAGE_BACKGROUNDS)[number]["key"];

/**
 * Secciones que se pueden ordenar u ocultar. Nombre, horario de hoy, calificación,
 * "Cómo llegar" y contacto siempre salen: eso no se puede quitar pagando.
 */
export const PAGE_BLOCKS = [
  { key: "loyalty", label: "Cliente frecuente" },
  { key: "happenings", label: "Eventos y promos" },
  { key: "about", label: "Cómo es" },
  { key: "hours", label: "Horario" },
  { key: "menu", label: "Menú" },
  { key: "story", label: "Su historia" },
  { key: "gallery", label: "Galería de fotos" },
  { key: "link", label: "Botón con enlace" },
] as const;
export type PageBlock = (typeof PAGE_BLOCKS)[number]["key"];

export const MAX_STORY_TITLE = 40;
export const MAX_STORY_TEXT = 600;
export const MAX_LINK_LABEL = 30;
const MAX_LINK_URL = 300;

const keysOf = <K extends string>(options: readonly { key: K }[]) => options.map((o) => o.key) as [K, ...K[]];

const blockKey = z.enum(keysOf(PAGE_BLOCKS));

const WEB_URL = z.url({ protocol: /^https?$/, hostname: z.regexes.domain });

/** Vacío o un enlace web; "wa.me/…" se completa con https. Otros protocolos no se aceptan. */
const linkUrl = z
  .string()
  .trim()
  .transform((v) => (v === "" || /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`))
  .refine((v) => v === "" || (v.length <= MAX_LINK_URL && WEB_URL.safeParse(v).success), "Revisa el enlace del botón: no parece una página web");

const fields = {
  template: z.enum(keysOf(PAGE_TEMPLATES)),
  background: z.enum(keysOf(PAGE_BACKGROUNDS)),
  /** Bloques visibles, en orden. */
  blocks: z.array(blockKey).transform((keys) => [...new Set(keys)]),
  storyTitle: z.string().trim().max(MAX_STORY_TITLE, `Máximo ${MAX_STORY_TITLE} letras`),
  storyText: z.string().trim().max(MAX_STORY_TEXT, `Máximo ${MAX_STORY_TEXT} letras`),
  linkLabel: z.string().trim().max(MAX_LINK_LABEL, `Máximo ${MAX_LINK_LABEL} letras`),
  linkUrl,
};

export const cafePageSchema = z.object(fields);
export type CafePage = z.output<typeof cafePageSchema>;

/** La ficha normal, la de todas las cafeterías sin página propia. */
export const DEFAULT_PAGE: CafePage = {
  template: "clasica",
  background: "crema",
  blocks: ["loyalty", "happenings", "about", "hours", "menu"],
  storyTitle: "",
  storyText: "",
  linkLabel: "",
  linkUrl: "",
};

/** Para leer: lo que falte o no se reconozca toma su valor normal, campo por campo. */
export const storedPageSchema = z
  .object({
    template: fields.template.catch(DEFAULT_PAGE.template),
    background: fields.background.catch(DEFAULT_PAGE.background),
    // Un bloque retirado se ignora sin perder el orden de los demás.
    blocks: z
      .array(z.unknown())
      .transform((keys) => [...new Set(keys.flatMap((k) => blockKey.safeParse(k).data ?? []))])
      .catch(() => [...DEFAULT_PAGE.blocks]),
    storyTitle: fields.storyTitle.catch(""),
    storyText: fields.storyText.catch(""),
    linkLabel: fields.linkLabel.catch(""),
    linkUrl: fields.linkUrl.catch(""),
  })
  .catch(() => ({ ...DEFAULT_PAGE, blocks: [...DEFAULT_PAGE.blocks] }));

/** Todos los bloques para el editor: primero los visibles en su orden y luego los ocultos. */
export const allBlocks = (visible: readonly PageBlock[]): PageBlock[] => [
  ...visible,
  ...PAGE_BLOCKS.map((b) => b.key).filter((k) => !visible.includes(k)),
];

/** "Plantilla Clásica · 5 bloques" */
export const describePage = (page: Pick<CafePage, "template" | "blocks">) =>
  `Plantilla ${PAGE_TEMPLATES.find((t) => t.key === page.template)?.label} · ${plural(page.blocks.length, "bloque", "bloques")}`;
