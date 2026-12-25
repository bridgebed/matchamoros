import type { CafeColor } from "@/modules/cafe-style/domain";
import { DAY_NAME, describeRange, scheduleRows, type OpeningShift, type SpecialDay, type Weekday } from "@/modules/cafes/domain";
import { describeRule, formatShortDate, type Happening } from "@/modules/happenings/domain";
import { weekdayOf } from "@/shared/lib/datetime";
import { formatMxn, priceLevelLabel } from "@/shared/lib/money";

/** "diario": parecido al sitio, para el día a día. "especial": rótulo completo, para promos y fechas. */
export type PostStyle = "diario" | "especial";
/** "post": 1080×1350 para el perfil. "historia": 1080×1920. */
export type PostFormat = "post" | "historia";

export const FORMAT_SIZE: Record<PostFormat, { width: number; height: number }> = {
  post: { width: 1080, height: 1350 },
  historia: { width: 1080, height: 1920 },
};

export interface PostMenuItem {
  id: string;
  name: string;
  /** Precio más bajo; null si no se ha capturado. */
  priceMxn: number | null;
  seasonal: boolean;
}

/** Lo que un post necesita saber de la cafetería. */
export interface PostCafe {
  id: string;
  name: string;
  slug: string;
  neighborhood: string | null;
  city: string;
  address: string | null;
  instagram: string | null;
  priceLevel: number | null;
  hours: OpeningShift[];
  /** Fechas con horario distinto, de hoy en adelante y en orden. */
  specialDays: SpecialDay[];
  /** Características marcadas, p. ej. "Wifi". */
  highlights: string[];
  /** Lo que hoy se puede pedir. */
  menu: PostMenuItem[];
  hasMenu: boolean;
  hasLocation: boolean;
  isPublished: boolean;
}

/** Con marca, el post sale a nombre de la cafetería y no de Matchamoros. */
export interface PostBrand {
  color: CafeColor;
  logoUrl: string | null;
  /** Cómo firma: su Instagram o su nombre. */
  name: string;
}

export type PostHappening = Pick<
  Happening,
  "id" | "kind" | "title" | "startsOn" | "endsOn" | "weekdays" | "startsAt" | "endsAt" | "priceMxn"
>;

/** De qué trata el post. */
export type PostSubject =
  | { kind: "cafe" }
  | { kind: "horario"; days: SpecialDay[] }
  | { kind: "menu"; items: PostMenuItem[] }
  | { kind: "aviso" }
  | { kind: "promo"; happening: PostHappening };

/** Lo que se escribe a mano en cada post. Vacío = no sale, o sale lo que dicen los datos. */
export interface PostTexts {
  tagline: string;
  cardNumber: string;
  idealFor: string;
  noteTitle: string;
  note: string;
  hook: string;
  /** Título de la tarjeta de un anuncio. */
  headline: string;
  /** Renglón al pie de la tarjeta de un anuncio. */
  detail: string;
  /** Productos escritos a mano, uno por renglón: "Ponche $45". */
  products: string;
}

export const EMPTY_TEXTS: PostTexts = { tagline: "", cardNumber: "", idealFor: "", noteTitle: "", note: "", hook: "", headline: "", detail: "", products: "" };

/** Un día y sus horas, o un producto y su precio. */
export interface AnnouncementRow {
  label: string;
  text: string;
}

export type Slide =
  | { kind: "cover"; eyebrow: string; title: string; tagline: string; place: string }
  | { kind: "facts"; rows: { label: string; text: string }[]; stub: string; detail: string }
  | { kind: "note"; title: string; body: string }
  | { kind: "closing"; sign: string; title: string; body: string }
  | { kind: "announcement"; hook: string; title: string; rows: AnnouncementRow[]; detail: string; where: string }
  | { kind: "story"; title: string; subtitle: string }
  | { kind: "list"; title: string; rows: { name: string; place: string; value: string }[] };

export const SLIDE_LABEL: Record<Slide["kind"], string> = {
  cover: "Portada",
  facts: "Lo esencial",
  note: "Nota del diario",
  closing: "Ver en vivo",
  announcement: "Anuncio",
  story: "Historia",
  list: "Lista",
};

const joinList = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items.at(-1)}`);
const place = (cafe: PostCafe) => cafe.neighborhood ?? cafe.city;

/** Qué encuentra la gente en la ficha en línea, solo con lo que de verdad está capturado. */
export function liveInfo(cafe: PostCafe): string {
  const items = [cafe.hours.length ? "horario de hoy" : null, cafe.hasMenu ? "menú" : null, cafe.hasLocation ? "cómo llegar" : null];
  const text = joinList(items.filter((i) => i !== null)) || "todos sus datos";
  return text[0].toUpperCase() + text.slice(1);
}

/** Cuándo toca: "24 dic · 7:00 p.m. – 9:00 p.m." o "Lun a Vie · hasta el 31 dic". */
export function happeningWhen(h: PostHappening): string {
  const rule = describeRule(h);
  if (h.endsOn !== h.startsOn) return rule;
  return h.startsAt ? `${formatShortDate(h.startsOn)} · ${rule}` : formatShortDate(h.startsOn);
}

/** Más fechas ya no se leen en una imagen. */
export const MAX_SPECIAL_DAYS = 5;

/** "Jueves 24 dic", sin "hoy" ni "mañana": la imagen se sigue viendo otros días. */
const dayRows = (days: SpecialDay[]): AnnouncementRow[] =>
  days.slice(0, MAX_SPECIAL_DAYS).map((d) => ({
    label: `${DAY_NAME[weekdayOf(d.date) as Weekday]} ${formatShortDate(d.date)}`,
    text: d.ranges.map(describeRange).join("\n") || "Cerrado",
  }));

export const MAX_PRODUCTS = 6;

/** "Ponche navideño $45" → producto y precio. El precio es opcional. */
export function parseProducts(text: string): AnnouncementRow[] {
  return text.split("\n").flatMap((line) => {
    const [, name, price] = /^(.*?)(?:[\s\-–:]*\$\s*(\d+(?:\.\d{1,2})?))?\s*$/.exec(line.trim()) ?? [];
    return name ? [{ label: name, text: price ? `$${price}` : "" }] : [];
  });
}

function announcementRows(subject: PostSubject, texts: PostTexts): AnnouncementRow[] {
  if (subject.kind === "horario") return dayRows(subject.days);
  if (subject.kind !== "menu") return [];
  const items = subject.items.map((i) => ({ label: i.name, text: i.priceMxn === null ? "" : formatMxn(i.priceMxn) }));
  return [...items, ...parseProducts(texts.products)].slice(0, MAX_PRODUCTS);
}

/** Lo que dice un anuncio si no se escribe otra cosa. */
export function announcementDefaults(subject: Exclude<PostSubject, { kind: "cafe" }>): Pick<PostTexts, "hook" | "headline" | "detail"> {
  if (subject.kind === "menu") return { hook: "¡Se antoja!", headline: "Menú especial", detail: "" };
  if (subject.kind === "aviso") return { hook: "¡Aviso!", headline: "", detail: "" };
  if (subject.kind === "horario") {
    const closed = subject.days.length > 0 && subject.days.every((d) => d.ranges.length === 0);
    const notes = [...new Set(subject.days.flatMap((d) => (d.note ? [d.note] : [])))];
    return { hook: closed ? "Cerramos" : "Horario especial", headline: joinList(notes), detail: "" };
  }
  const { happening } = subject;
  const price = happening.priceMxn === null ? null : formatMxn(happening.priceMxn);
  return { hook: happening.kind.hook, headline: happening.title, detail: [happeningWhen(happening), price].filter(Boolean).join(" · ") };
}

const trimmed = (texts: PostTexts) => Object.fromEntries(Object.entries(texts).map(([k, v]) => [k, v.trim()])) as unknown as PostTexts;

/** Lo escrito a mano y, donde no hay nada, lo que dicen los datos. */
function announcementTexts(subject: Exclude<PostSubject, { kind: "cafe" }>, texts: PostTexts) {
  const [t, defaults] = [trimmed(texts), announcementDefaults(subject)];
  return { hook: t.hook || defaults.hook, title: t.headline || defaults.headline, detail: t.detail || defaults.detail };
}

/** Las imágenes que salen para lo elegido, en orden. */
export function buildSlides(cafe: PostCafe, subject: PostSubject, format: PostFormat, texts: PostTexts): Slide[] {
  if (subject.kind !== "cafe") {
    return [
      {
        kind: "announcement",
        ...announcementTexts(subject, texts),
        rows: announcementRows(subject, texts),
        where: `${cafe.name}, ${place(cafe)}`,
      },
    ];
  }

  const t = trimmed(texts);
  if (format === "historia") {
    return [{ kind: "story", title: cafe.name, subtitle: [t.tagline, place(cafe)].filter(Boolean).join(", ") }];
  }

  const rows = [
    { label: "Lugar", text: cafe.name },
    { label: "Dirección", text: [cafe.address, cafe.neighborhood].filter(Boolean).join(", ") },
    { label: "Horario", text: scheduleRows(cafe.hours).map((r) => `${r.label} ${r.hours}`).join("\n") },
  ].filter((r) => r.text);
  const facts: Slide = {
    kind: "facts",
    rows,
    stub: t.idealFor ? `Ideal para ${t.idealFor}` : joinList(cafe.highlights.slice(0, 3)) || "Café en Matamoros",
    detail: cafe.priceLevel ? `Precio ${priceLevelLabel(cafe.priceLevel)}` : "",
  };
  const slides: Slide[] = [
    { kind: "cover", eyebrow: t.cardNumber ? `Ficha cafetera No. ${t.cardNumber}` : "Ficha cafetera", title: cafe.name, tagline: t.tagline, place: place(cafe) },
    // Con solo el nombre, el boleto saldría vacío.
    ...(rows.length > 1 ? [facts] : []),
  ];
  if (t.note) slides.push({ kind: "note", title: t.noteTitle || "Mi nota", body: t.note });
  slides.push({
    kind: "closing",
    sign: cafe.hours.length ? "¿Abierto?" : "¿Vamos?",
    title: "Míralo en vivo",
    body: `${liveInfo(cafe)}.\nLink en la bio.`,
  });
  return slides;
}

/** Texto para pegar en Instagram. `url` es la ficha en línea. */
export function buildCaption(cafe: PostCafe, subject: PostSubject, texts: PostTexts, url: string): string {
  const name = cafe.instagram ? `${cafe.name} (@${cafe.instagram})` : cafe.name;
  const intro = [];
  if (subject.kind === "cafe") intro.push(texts.tagline.trim(), texts.note.trim());
  else {
    const { hook, title, detail } = announcementTexts(subject, texts);
    // "Horario especial: Navidad" pero "¡Sí hay! Galleta New York".
    intro.push([hook, title].filter(Boolean).join(/[!?.:]$/.test(hook) ? " " : ": "));
    if (subject.kind === "horario") intro.push(...dayRows(subject.days).map((r) => `🕒 ${r.label}: ${r.text.replaceAll("\n", " y ")}`));
    if (subject.kind === "menu") intro.push(...announcementRows(subject, texts).map((r) => ["☕", r.label, r.text].filter(Boolean).join(" ")));
    intro.push(detail);
  }
  return [
    [name, ...intro].filter(Boolean).join("\n"),
    `📍 ${[cafe.address, place(cafe)].filter(Boolean).join(", ")}`,
    `${liveInfo(cafe)} en ${url.replace(/^https?:\/\//, "")} (link en la bio)`,
    "#Matchamoros #Matamoros #CaféEnMatamoros",
  ].join("\n\n");
}
