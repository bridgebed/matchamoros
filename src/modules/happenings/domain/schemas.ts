import { z } from "zod";

export const HAPPENING_COLORS = ["event", "promo", "season", "forest"] as const;
export type HappeningColor = (typeof HAPPENING_COLORS)[number];

/** Cómo se pregunta "¿Cuándo?": un día, varios días o sin fecha final. */
export const WHEN_MODES = ["day", "range", "always"] as const;
export type WhenMode = (typeof WHEN_MODES)[number];

/** Tipo de evento o promo. Viene de `happening_kinds` y se edita en Catálogos. */
export interface HappeningKind {
  key: string;
  label: string;
  /** Ejemplos que salen al elegirlo. */
  hint: string | null;
  icon: string | null;
  color: HappeningColor;
  /** Con qué "¿Cuándo?" empieza uno nuevo. */
  defaultWhen: WhenMode;
  /** Frase grande de sus posts. */
  hook: string;
}

/** Lo que se muestra al público y lo que usa la lógica de fechas. */
export interface Happening {
  id: string;
  kind: HappeningKind;
  title: string;
  description: string | null;
  /** Fechas locales "AAAA-MM-DD". */
  startsOn: string;
  endsOn: string | null;
  /** 0 = domingo. Vacío = todos los días. */
  weekdays: number[];
  /** "HH:MM" o null. */
  startsAt: string | null;
  endsAt: string | null;
  priceMxn: number | null;
  link: string | null;
}

const emptyToNull = (v: string | null | undefined) => (v ? v : null);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida");
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora inválida");

export const happeningInputSchema = z
  .object({
    id: z.uuid().optional(),
    kind: z.string().regex(/^[a-z][a-z0-9_]*$/, "Elige el tipo"),
    title: z.string().trim().min(1, "Ponle título").max(120),
    description: z.string().trim().max(1000).nullish().transform(emptyToNull),
    startsOn: date,
    endsOn: date.or(z.literal("")).nullish().transform(emptyToNull),
    weekdays: z.array(z.number().int().min(0).max(6)).max(7).default([]).transform((d) => [...new Set(d)].sort()),
    startsAt: time.or(z.literal("")).nullish().transform(emptyToNull),
    endsAt: time.or(z.literal("")).nullish().transform(emptyToNull),
    priceMxn: z
      .union([z.number(), z.string()])
      .nullish()
      .transform((v) => (v === "" || v == null ? null : Number(v)))
      .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 100000), "Precio inválido"),
    link: z
      .string()
      .trim()
      .nullish()
      .transform(emptyToNull)
      .refine((v) => v === null || /^https?:\/\/\S+$/i.test(v), "El enlace debe empezar con https://"),
    isPublished: z.boolean().default(true),
  })
  .refine((v) => !v.endsOn || v.endsOn >= v.startsOn, { message: "La fecha final va después de la inicial", path: ["endsOn"] })
  .refine((v) => !v.endsAt || v.startsAt, { message: "Pon también la hora de inicio", path: ["startsAt"] })
  .refine((v) => !v.endsAt || !v.startsAt || v.endsAt > v.startsAt, { message: "La hora final va después de la inicial", path: ["endsAt"] });

export type HappeningInput = z.output<typeof happeningInputSchema>;
