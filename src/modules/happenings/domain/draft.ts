import { addDays, weekdayOf } from "./schedule";
import type { Happening, HappeningKind, WhenMode } from "./schemas";

/**
 * Lo que se captura en la hoja de promos. Se guarda distinto a como se pregunta:
 * "¿Cuándo?" (un día, varios, siempre) se traduce aquí a fechas, y "Todo el día" a horas vacías.
 */
export interface HappeningDraft {
  id?: string;
  kind: HappeningKind;
  title: string;
  description: string;
  mode: WhenMode;
  startsOn: string;
  endsOn: string;
  weekdays: number[];
  allDay: boolean;
  startsAt: string;
  endsAt: string;
  priceMxn: string;
  link: string;
  isPublished: boolean;
}

/** Horario típico según el "¿Cuándo?" con que empieza el tipo. */
const TYPICAL_HOURS: Record<WhenMode, { startsAt: string; endsAt: string }> = {
  day: { startsAt: "19:00", endsAt: "21:00" },
  always: { startsAt: "16:00", endsAt: "18:00" },
  range: { startsAt: "09:00", endsAt: "20:00" },
};

const WEEKDAYS = [1, 2, 3, 4, 5];

/** Punto de partida según el tipo: lo de un solo día empieza con hora; lo demás, todo el día. */
export function emptyDraft(kind: HappeningKind, today: string): HappeningDraft {
  return {
    kind,
    title: "",
    description: "",
    mode: kind.defaultWhen,
    startsOn: today,
    endsOn: kind.defaultWhen === "range" ? addDays(today, 30) : "",
    weekdays: [],
    allDay: kind.defaultWhen !== "day",
    ...TYPICAL_HOURS[kind.defaultWhen],
    priceMxn: "",
    link: "",
    isPublished: true,
  };
}

export function toDraft(h: Happening & { isPublished: boolean }): HappeningDraft {
  return {
    id: h.id,
    kind: h.kind,
    title: h.title,
    description: h.description ?? "",
    mode: h.endsOn === null ? "always" : h.endsOn === h.startsOn ? "day" : "range",
    startsOn: h.startsOn,
    endsOn: h.endsOn ?? "",
    weekdays: h.weekdays,
    allDay: h.startsAt === null,
    startsAt: h.startsAt ?? TYPICAL_HOURS[h.kind.defaultWhen].startsAt,
    endsAt: h.startsAt === null ? TYPICAL_HOURS[h.kind.defaultWhen].endsAt : (h.endsAt ?? ""),
    priceMxn: h.priceMxn === null ? "" : String(h.priceMxn),
    link: h.link ?? "",
    isPublished: h.isPublished,
  };
}

/** Fechas, días y horas que de verdad se guardan según lo elegido. */
function resolveWhen(d: HappeningDraft) {
  const endsOn = d.mode === "always" ? "" : d.mode === "day" ? d.startsOn : d.endsOn;
  return {
    startsOn: d.startsOn,
    endsOn,
    weekdays: endsOn !== "" && endsOn === d.startsOn ? [] : d.weekdays,
    startsAt: d.allDay ? "" : d.startsAt,
    endsAt: d.allDay ? "" : d.endsAt,
  };
}

/** Lo que solo la hoja puede revisar: "Varios días" sin fecha final se guardaría como "Siempre". */
export function draftErrors(d: HappeningDraft): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  if (!d.startsOn) errors.startsOn = ["Elige la fecha"];
  if (d.mode === "range" && !d.endsOn) errors.endsOn = ["Elige hasta cuándo"];
  if (!d.allDay && !d.startsAt) errors.startsAt = ["Pon la hora o marca Todo el día"];
  return errors;
}

/** Entrada para `saveHappening` (que valida todo con el esquema). */
export function draftToInput(d: HappeningDraft) {
  const { id, kind, title, description, priceMxn, isPublished } = d;
  return { id, kind: kind.key, title, description, priceMxn, isPublished, link: withProtocol(d.link), ...resolveWhen(d) };
}

/** "instagram.com/p/…" pegado sin https también vale. */
function withProtocol(link: string): string {
  const clean = link.trim();
  return clean && !/^[a-z][a-z\d+.-]*:/i.test(clean) ? `https://${clean}` : clean;
}

/** El borrador como se verá publicado, aunque le falten datos. */
export function draftToPreview(d: HappeningDraft, today: string): Happening {
  const when = resolveWhen({ ...d, startsOn: d.startsOn || today });
  const price = Number(d.priceMxn);
  return {
    id: d.id ?? "preview",
    kind: d.kind,
    title: d.title.trim() || "Tu título aquí",
    description: d.description.trim() || null,
    startsOn: when.startsOn,
    endsOn: when.endsOn || null,
    weekdays: when.weekdays,
    startsAt: when.startsAt || null,
    endsAt: when.startsAt && when.endsAt ? when.endsAt : null,
    priceMxn: d.priceMxn.trim() !== "" && Number.isFinite(price) ? price : null,
    link: null,
  };
}

export interface QuickRange {
  label: string;
  startsOn: string;
  endsOn: string;
}

const MONTH_NAMES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** Atajos de fechas para "Varios días". El mes es el actual, o el que sigue si a este le queda poco. */
export function quickRanges(today: string): QuickRange[] {
  const weekday = weekdayOf(today);
  const sunday = addDays(today, (7 - weekday) % 7);
  const saturday = addDays(sunday, -1);
  const nextMonth = Number(today.slice(8, 10)) > 20;
  const monthIndex = Number(today.slice(5, 7)) - 1 + (nextMonth ? 1 : 0);
  const year = Number(today.slice(0, 4));
  const isoDay = (day: number, month: number) => new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
  return [
    ...(weekday === 0 || weekday === 6 ? [] : [{ label: "Esta semana", startsOn: today, endsOn: sunday }]),
    ...(weekday === 0 ? [] : [{ label: "Este finde", startsOn: saturday, endsOn: sunday }]),
    { label: `Todo ${MONTH_NAMES[monthIndex % 12]}`, startsOn: isoDay(1, monthIndex), endsOn: isoDay(0, monthIndex + 1) },
  ];
}

export interface HappeningIdea {
  label: string;
  /** Clave del tipo; si ese tipo se borró, la idea no se ofrece. */
  kindKey: string;
  /** El borrador que deja listo; solo falta ajustar. */
  fill: (kind: HappeningKind, today: string) => HappeningDraft;
}

/** El próximo día de la semana dado (hoy cuenta). */
const upcomingWeekday = (today: string, weekday: number) => addDays(today, (weekday - weekdayOf(today) + 7) % 7);

const idea = (label: string, kindKey: string, changes: (today: string) => Partial<HappeningDraft>): HappeningIdea => ({
  label,
  kindKey,
  fill: (kind, today) => ({ ...emptyDraft(kind, today), ...changes(today) }),
});

export const HAPPENING_IDEAS: readonly HappeningIdea[] = [
  idea("2x1", "promo", () => ({ title: "2x1 en lattes", weekdays: WEEKDAYS, allDay: false })),
  idea("Happy hour", "promo", () => ({ title: "Happy hour", weekdays: WEEKDAYS, allDay: false, startsAt: "17:00", endsAt: "19:00" })),
  idea("Noche de música", "evento", (today) => ({
    title: "Noche de música en vivo",
    startsOn: upcomingWeekday(today, 5),
    startsAt: "20:00",
    endsAt: "22:00",
  })),
  idea("Bebida de temporada", "temporada", () => ({ title: "Bebida de temporada" })),
  idea("Cata", "evento", (today) => ({ title: "Cata de café", startsOn: upcomingWeekday(today, 6), startsAt: "11:00", endsAt: "12:30" })),
];
