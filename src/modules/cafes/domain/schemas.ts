import { z } from "zod";
import { parseTime } from "./hours";
import { normalizeInstagram } from "./profile";
import { slugify } from "./slug";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .default(null);

/** Vacío no es 0: sin esto, una cafetería sin pin se guardaba en medio del mar (0, 0). */
const coordinate = (max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? NaN : Number(v)),
    z.number("Pon el pin en el mapa").min(-max, "Pin fuera del mapa").max(max, "Pin fuera del mapa"),
  );

export const CAFE_STATUSES = ["active", "temporarily_closed", "closed"] as const;
export const CAFE_STATUS_LABELS: Record<(typeof CAFE_STATUSES)[number], string> = {
  active: "Abierta",
  temporarily_closed: "Cerrada temporalmente",
  closed: "Cerró definitivamente",
};

const cafeFields = z.object({
  name: z.string().trim().min(1, "Ponle nombre").max(120),
  slug: z.string().trim().max(80).optional(),
  description: optionalText(1000),
  address: optionalText(200),
  neighborhood: optionalText(80),
  city: z.string().trim().min(1).max(80).default("Matamoros"),
  phone: optionalText(30),
  instagram: z.preprocess((v) => (typeof v === "string" ? normalizeInstagram(v) : v), optionalText(60)),
  website: z
    .preprocess(
      // "cafedelrio.mx" también vale: se le pone https:// adelante.
      (v) => (typeof v === "string" && v.trim() && !/^https?:\/\//i.test(v.trim()) ? `https://${v.trim()}` : v),
      z.union([z.literal(""), z.url("Revisa la dirección del sitio")]),
    )
    .nullable()
    .default(null)
    .transform((v) => (v ? v : null)),
  priceLevel: z.preprocess(
    (v) => (v === "" || v === undefined ? null : v),
    z.coerce.number().int().min(1).max(4).nullable(),
  ),
  status: z.enum(CAFE_STATUSES).default("active"),
  isPublished: z.coerce.boolean().default(false),
  lat: coordinate(90),
  lng: coordinate(180),
  });

/** Una cafetería completa, como llega del alta rápida o del importador. */
export const cafeInputSchema = cafeFields
  .transform((v) => ({ ...v, slug: slugify(v.slug || v.name) }))
  .refine((v) => v.slug.length > 0, { message: "El nombre necesita letras o números", path: ["name"] });

export type CafeInput = z.output<typeof cafeInputSchema>;

/** Hojas de la ficha que guardan datos de la cafetería. Cada una manda solo lo suyo, para no pisar lo demás. */
export const cafeSectionSchemas = {
  basicos: cafeFields.pick({ name: true, description: true, priceLevel: true, status: true }).refine((v) => slugify(v.name).length > 0, {
    message: "El nombre necesita letras o números",
    path: ["name"],
  }),
  ubicacion: cafeFields.pick({ address: true, neighborhood: true, city: true, lat: true, lng: true }),
  contacto: cafeFields.pick({ phone: true, instagram: true, website: true }),
};
export type CafeSection = keyof typeof cafeSectionSchemas;
/** Cambio parcial. `slug` e `isPublished` no se editan así. */
export type CafePatch = Partial<Omit<CafeInput, "slug" | "isPublished">>;

const timeSchema = z.string().refine(
  (v) => {
    try {
      parseTime(v);
      return true;
    } catch {
      return false;
    }
  },
  { message: "Hora inválida" },
);

const rangeFields = { opensAt: timeSchema, closesAt: timeSchema };
const SAME_TIMES = { message: "Apertura y cierre no pueden ser iguales" };

const rangeSchema = z.object(rangeFields).refine((r) => r.opensAt !== r.closesAt, SAME_TIMES);

export const shiftSchema = z
  .object({ weekday: z.coerce.number().int().min(0).max(6), ...rangeFields })
  .refine((s) => s.opensAt !== s.closesAt, SAME_TIMES);

export const hoursInputSchema = z.array(shiftSchema).max(42);
export type HoursInput = z.output<typeof hoursInputSchema>;

/** Días con horario distinto al semanal, uno por fecha. Sin turnos = cerrado. */
export const specialDaysInputSchema = z
  .array(
    z.object({
      date: z.iso.date("Elige la fecha"),
      ranges: z.array(rangeSchema).max(3),
      note: optionalText(60),
    }),
  )
  .max(60)
  .refine((days) => new Set(days.map((d) => d.date)).size === days.length, { message: "Hay dos horarios para la misma fecha" });
export type SpecialDaysInput = z.output<typeof specialDaysInputSchema>;

/** Valores de atributos: booleano, texto (enum o libre) o número. */
export const attributeValueSchema = z.union([z.boolean(), z.string().max(200), z.number()]).nullable();
export const attributesInputSchema = z.record(
  z.string().regex(/^[a-z][a-z0-9_]*$/),
  attributeValueSchema,
);
export type AttributesInput = z.output<typeof attributesInputSchema>;
