import type { CafeColor } from "@/modules/cafe-style/domain";
import { scheduleRows, type OpeningShift } from "@/modules/cafes/domain";
import { describeRule, formatShortDate, type Happening } from "@/modules/happenings/domain";
import { formatMxn } from "@/shared/lib/money";

/** "diario": parecido al sitio, para el día a día. "especial": rótulo completo, para promos y fechas. */
export type PostStyle = "diario" | "especial";
/** "post": 1080×1350 para el perfil. "historia": 1080×1920. */
export type PostFormat = "post" | "historia";

export const FORMAT_SIZE: Record<PostFormat, { width: number; height: number }> = {
  post: { width: 1080, height: 1350 },
  historia: { width: 1080, height: 1920 },
};

/** Lo que un post necesita saber de la cafetería. */
export interface PostCafe {
  name: string;
  slug: string;
  neighborhood: string | null;
  city: string;
  address: string | null;
  instagram: string | null;
  priceLevel: number | null;
  hours: OpeningShift[];
  /** Características marcadas, p. ej. "Wifi". */
  highlights: string[];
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

/** Lo que se escribe a mano en cada post. Vacío = no sale. */
export interface PostTexts {
  tagline: string;
  cardNumber: string;
  idealFor: string;
  noteTitle: string;
  note: string;
  hook: string;
}

export const EMPTY_TEXTS: PostTexts = { tagline: "", cardNumber: "", idealFor: "", noteTitle: "", note: "", hook: "" };

export type Slide =
  | { kind: "cover"; eyebrow: string; title: string; tagline: string; place: string }
  | { kind: "facts"; rows: { label: string; text: string }[]; stub: string; detail: string }
  | { kind: "note"; title: string; body: string }
  | { kind: "closing"; sign: string; title: string; body: string }
  | { kind: "happening"; hook: string; title: string; detail: string; where: string }
  | { kind: "story"; title: string; subtitle: string }
  | { kind: "list"; title: string; rows: { name: string; place: string; value: string }[] };

export const SLIDE_LABEL: Record<Slide["kind"], string> = {
  cover: "Portada",
  facts: "Lo esencial",
  note: "Nota del diario",
  closing: "Ver en vivo",
  happening: "Promo",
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

/** Las imágenes que salen para lo elegido, en orden. */
export function buildSlides(cafe: PostCafe, happening: PostHappening | null, format: PostFormat, texts: PostTexts): Slide[] {
  const t = Object.fromEntries(Object.entries(texts).map(([k, v]) => [k, v.trim()])) as unknown as PostTexts;

  if (happening) {
    const price = happening.priceMxn === null ? null : formatMxn(happening.priceMxn);
    return [
      {
        kind: "happening",
        hook: t.hook || happening.kind.hook,
        title: happening.title,
        detail: [happeningWhen(happening), price].filter(Boolean).join(" · "),
        where: `${cafe.name}, ${place(cafe)}`,
      },
    ];
  }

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
    detail: cafe.priceLevel ? `Precio ${"$".repeat(cafe.priceLevel)}` : "",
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
export function buildCaption(cafe: PostCafe, happening: PostHappening | null, texts: PostTexts, url: string): string {
  const name = cafe.instagram ? `${cafe.name} (@${cafe.instagram})` : cafe.name;
  const intro = happening
    ? [`${texts.hook.trim() || happening.kind.hook} ${happening.title}`, happeningWhen(happening)]
    : [texts.tagline.trim(), texts.note.trim()];
  return [
    [name, ...intro].filter(Boolean).join("\n"),
    `📍 ${[cafe.address, place(cafe)].filter(Boolean).join(", ")}`,
    `${liveInfo(cafe)} en ${url.replace(/^https?:\/\//, "")} (link en la bio)`,
    "#Matchamoros #Matamoros #CaféEnMatamoros",
  ].join("\n\n");
}
