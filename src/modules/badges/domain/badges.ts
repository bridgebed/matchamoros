/** Insignias del diario: su regla, su apariencia y quién la gana. Dominio puro. */
import { z } from "zod";
import { CAFE_COLORS, type CafeColor } from "@/modules/cafe-style/domain";
import { normalizeText } from "@/shared/lib/text";
import { isAlone, topCafe, weekStreak, type DatedVisit } from "./visits";

/** Qué se cuenta. Una forma nueva se agrega aquí y en `COUNTERS`, sin migración. */
export const BADGE_COUNTS = [
  { key: "visits", label: "Visitas", one: "visita", many: "visitas" },
  { key: "cafes", label: "Cafeterías distintas", one: "cafetería", many: "cafeterías distintas" },
  { key: "same_cafe", label: "Veces en la misma cafetería", one: "visita a una cafetería", many: "visitas a la misma cafetería" },
  { key: "tastings", label: "Productos distintos", one: "producto", many: "productos distintos" },
  { key: "weeks", label: "Semanas seguidas", one: "semana", many: "semanas seguidas" },
] as const;
export type BadgeCount = (typeof BADGE_COUNTS)[number]["key"];

export const BADGE_FRAMES = [
  { key: "circle", label: "Círculo" },
  { key: "seal", label: "Sello" },
  { key: "tile", label: "Azulejo" },
  { key: "stamp", label: "Timbre" },
  { key: "none", label: "Sin marco" },
] as const;
export type BadgeFrame = (typeof BADGE_FRAMES)[number]["key"];

/** Cómo se ve antes de ganarla. "secret" no dice ni su nombre. */
export const BADGE_LOCKS = [
  { value: "gray", label: "En gris" },
  { value: "silhouette", label: "Silueta" },
  { value: "secret", label: "Sorpresa" },
] as const;
export type BadgeLock = (typeof BADGE_LOCKS)[number]["value"];

const keysOf = <K extends string>(options: readonly { key: K }[]) => options.map((o) => o.key) as [K, ...K[]];

/** Estricto: una regla con un filtro que no se reconoce no se debe ganar como si no lo tuviera. */
export const badgeRuleSchema = z.strictObject({
  count: z.enum(keysOf(BADGE_COUNTS)),
  goal: z.number("Pon la meta").int("Sin decimales").min(1, "Mínimo 1").max(500, "Máximo 500"),
  /** Desde `from` y antes de `to`; si `to` es menor, pasa de medianoche. */
  hours: z
    .strictObject({ from: z.number().int().min(0).max(23), to: z.number().int().min(1).max(24) })
    .refine((h) => h.from !== h.to, "Elige dos horas distintas")
    .optional(),
  /** 0 = domingo. */
  weekdays: z.array(z.number().int().min(0).max(6)).min(1, "Elige al menos un día").max(7).optional(),
  company: z.literal(true).optional(),
  notes: z.literal(true).optional(),
  photo: z.literal(true).optional(),
  /** Palabra que debe aparecer en algo que probaste. */
  tasting: z.string().trim().min(2, "Escribe qué hay que probar").max(40, "Máximo 40 letras").optional(),
  cafeIds: z.array(z.uuid()).min(1, "Elige al menos una cafetería").max(50, "Máximo 50 cafeterías").optional(),
});
export type BadgeRule = z.output<typeof badgeRuleSchema>;

const lookFields = {
  emoji: z.string().trim().max(16, "Pon solo un emoji").regex(/\p{Extended_Pictographic}/u, "Pon un emoji"),
  frame: z.enum(keysOf(BADGE_FRAMES)),
  color: z.enum(keysOf(CAFE_COLORS)),
  locked: z.enum(BADGE_LOCKS.map((l) => l.value)),
};
export const DEFAULT_LOOK: BadgeLook = { emoji: "☕", frame: "circle", color: "bosque", locked: "gray" };
export interface BadgeLook {
  emoji: string;
  frame: BadgeFrame;
  color: CafeColor;
  locked: BadgeLock;
}
/** Para leer: lo que falte o no se reconozca toma su valor normal. */
export const storedLookSchema = z.object({
  emoji: lookFields.emoji.catch(DEFAULT_LOOK.emoji),
  frame: lookFields.frame.catch(DEFAULT_LOOK.frame),
  color: lookFields.color.catch(DEFAULT_LOOK.color),
  locked: lookFields.locked.catch(DEFAULT_LOOK.locked),
});

const optionalDate = z.iso.date("Elige la fecha").nullable();

export const badgeInputSchema = z
  .object({
    /** Sin id es una insignia nueva. */
    id: z.uuid().optional(),
    name: z.string().trim().min(1, "Ponle nombre").max(40, "Máximo 40 letras"),
    hint: z.string().trim().max(100, "Máximo 100 letras").nullable().transform((v) => v || null),
    rule: badgeRuleSchema,
    look: z.object(lookFields),
    imagePath: z.string().regex(/^[a-zA-Z0-9-]+\.(webp|png)$/).nullable(),
    startsOn: optionalDate,
    endsOn: optionalDate,
    isActive: z.boolean(),
  })
  .refine((b) => (b.startsOn === null) === (b.endsOn === null), { message: "Pon las dos fechas", path: ["endsOn"] })
  .refine((b) => !b.startsOn || !b.endsOn || b.endsOn >= b.startsOn, { message: "Termina antes de empezar", path: ["endsOn"] });
export type BadgeInput = z.output<typeof badgeInputSchema>;

export interface Badge extends Omit<BadgeInput, "id"> {
  id: string;
  imageUrl: string | null;
}

export interface BadgeAward {
  badgeId: string;
  visitId: string | null;
  /** Fecha local "AAAA-MM-DD". */
  earnedOn: string;
}

const COUNTERS: Record<BadgeCount, (visits: readonly DatedVisit[], rule: BadgeRule) => number> = {
  visits: (v) => v.length,
  cafes: (v) => new Set(v.map((x) => x.cafeId)).size,
  same_cafe: (v) => topCafe(v)?.visits ?? 0,
  tastings: (v, rule) => new Set(v.flatMap((x) => matchingTastings(x, rule.tasting))).size,
  // La mejor racha no depende de qué día es hoy.
  weeks: (v) => weekStreak(v.map((x) => x.day), "2024-01-01").best,
};

function matchingTastings(visit: DatedVisit, word: string | undefined): string[] {
  const names = visit.tastings.map((t) => normalizeText(t.name));
  return word ? names.filter((n) => n.includes(normalizeText(word))) : names;
}

type Counted = Pick<Badge, "rule" | "startsOn" | "endsOn">;

function counts(visit: DatedVisit, { rule, startsOn, endsOn }: Counted): boolean {
  const { hours, weekdays } = rule;
  if (startsOn && visit.day < startsOn) return false;
  if (endsOn && visit.day > endsOn) return false;
  if (hours) {
    const after = visit.hour >= hours.from;
    const before = visit.hour < hours.to;
    if (hours.from < hours.to ? !(after && before) : !(after || before)) return false;
  }
  if (weekdays && !weekdays.includes(visit.weekday)) return false;
  if (rule.company && isAlone(visit.companions)) return false;
  if (rule.notes && !visit.notes?.trim()) return false;
  if (rule.photo && !visit.hasPhoto) return false;
  if (rule.tasting && matchingTastings(visit, rule.tasting).length === 0) return false;
  return !rule.cafeIds || rule.cafeIds.includes(visit.cafeId);
}

/** Cuánto lleva, sin pasar de la meta. */
export function badgeProgress(badge: Counted, visits: readonly DatedVisit[]): number {
  return Math.min(badge.rule.goal, COUNTERS[badge.rule.count](visits.filter((v) => counts(v, badge)), badge.rule));
}

export type BadgeStatus = "active" | "scheduled" | "ended" | "retired";
export function badgeStatus(badge: Pick<Badge, "isActive" | "startsOn" | "endsOn">, today: string): BadgeStatus {
  if (!badge.isActive) return "retired";
  if (badge.startsOn && today < badge.startsOn) return "scheduled";
  if (badge.endsOn && today > badge.endsOn) return "ended";
  return "active";
}

/** La visita con la que se completó: la recién guardada, si sin ella faltaba; si no, la primera con la que alcanza. */
function completingVisit(badge: Badge, visits: readonly DatedVisit[], newVisitId?: string): DatedVisit {
  const isDone = (some: readonly DatedVisit[]) => badgeProgress(badge, some) >= badge.rule.goal;
  const added = visits.find((v) => v.id === newVisitId);
  if (added && !isDone(visits.filter((v) => v !== added))) return added;
  const sorted = [...visits].sort((a, b) => Date.parse(a.visitedAt) - Date.parse(b.visitedAt));
  let low = 1;
  let high = sorted.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (isDone(sorted.slice(0, middle))) high = middle;
    else low = middle + 1;
  }
  return sorted[low - 1];
}

/**
 * Las que ya se cumplieron y todavía no están guardadas. Una temporal que terminó también cuenta:
 * una visita hecha a tiempo pudo subirse después, al recuperar la señal.
 */
export function newAwards(
  badges: readonly Badge[],
  awards: readonly BadgeAward[],
  visits: readonly DatedVisit[],
  today: string,
  newVisitId?: string,
): BadgeAward[] {
  const awarded = new Set(awards.map((a) => a.badgeId));
  return badges
    .filter((b) => !awarded.has(b.id) && ["active", "ended"].includes(badgeStatus(b, today)) && badgeProgress(b, visits) >= b.rule.goal)
    .map((b) => {
      const visit = completingVisit(b, visits, newVisitId);
      return { badgeId: b.id, visitId: visit.id, earnedOn: visit.day };
    });
}

/** Lo que se pinta en el diario. De una sorpresa sin ganar no viaja nada que la delate. */
export interface BadgeView {
  id: string;
  name: string;
  hint: string;
  look: BadgeLook;
  imageUrl: string | null;
  goal: number;
  count: number;
  /** Fecha local en que se ganó; `null` si todavía no. */
  earnedOn: string | null;
  /** Último día para ganarla, si es temporal y sigue pendiente. */
  endsOn: string | null;
}

export function toBadgeView(badge: Badge, count: number, earnedOn: string | null): BadgeView {
  const { id, name, look, imageUrl, rule } = badge;
  const endsOn = earnedOn ? null : badge.endsOn;
  if (!earnedOn && look.locked === "secret") {
    return {
      id,
      name: "Sorpresa",
      hint: "Sigue registrando visitas para descubrirla",
      look: { ...DEFAULT_LOOK, frame: look.frame, locked: "secret" },
      imageUrl: null,
      goal: 0,
      count: 0,
      earnedOn: null,
      endsOn,
    };
  }
  return { id, name, hint: badge.hint ?? describeRule(rule), look, imageUrl, goal: rule.goal, count: earnedOn ? rule.goal : count, earnedOn, endsOn };
}

/** Pasaporte: primero las temporales por ganar, luego las ganadas y al final las demás, según lo que falta. */
export function passportBadges(badges: readonly Badge[], awards: readonly BadgeAward[], visits: readonly DatedVisit[], today: string): BadgeView[] {
  const earned = new Map(awards.map((a) => [a.badgeId, a.earnedOn]));
  const rank = (b: BadgeView) => (b.endsOn ? 0 : b.earnedOn ? 1 : 2);
  const missing = (b: BadgeView) => (b.goal ? b.count / b.goal : -1);
  return badges
    .filter((b) => earned.has(b.id) || badgeStatus(b, today) === "active")
    .map((b) => toBadgeView(b, badgeProgress(b, visits), earned.get(b.id) ?? null))
    .sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? (a.endsOn ?? "").localeCompare(b.endsOn ?? "") : missing(b) - missing(a)));
}

/** 0 → "12 a.m.", 19 → "7 p.m." */
export const hourLabel = (hour: number) => `${hour % 12 || 12} ${hour % 24 < 12 ? "a.m." : "p.m."}`;

const WEEKDAYS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

/** La regla en palabras: "3 visitas antes de las 9 a.m.". */
export function describeRule(rule: BadgeRule): string {
  const unit = BADGE_COUNTS.find((c) => c.key === rule.count)!;
  const { hours, weekdays } = rule;
  return [
    `${rule.goal} ${rule.goal === 1 ? unit.one : unit.many}`,
    hours ? (hours.from === 0 ? `antes de las ${hourLabel(hours.to)}` : hours.to === 24 ? `desde las ${hourLabel(hours.from)}` : `entre ${hourLabel(hours.from)} y ${hourLabel(hours.to)}`) : null,
    weekdays ? `en ${[...weekdays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => WEEKDAYS[d]).join(", ")}` : null,
    rule.company ? "con alguien más" : null,
    rule.notes ? "con notas" : null,
    rule.photo ? "con foto" : null,
    rule.tasting ? `probando «${rule.tasting}»` : null,
    rule.cafeIds ? (rule.cafeIds.length === 1 ? "en una cafetería elegida" : `en ${rule.cafeIds.length} cafeterías elegidas`) : null,
  ]
    .filter(Boolean)
    .join(" ");
}
