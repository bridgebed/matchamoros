import { DAY_NAME, formatTime, parseTime, specialDayOn, type OpeningShift, type SpecialDay, type Weekday } from "@/modules/cafes/domain";
import { formatShortDate, weekdayOf } from "@/shared/lib/datetime";
import { formatMxn } from "@/shared/lib/money";
import { normalizeText } from "@/shared/lib/text";
import { happeningWhen, type PostHappening, type PostMenuItem } from "./content";

/** Qué dato muestra la lista; también decide el orden. */
export type ListKind = "temprano" | "tarde" | "fecha" | "promos" | "producto" | "cafeterias";

export const LIST_KIND_LABELS: Record<ListKind, string> = {
  temprano: "Las que abren más temprano",
  tarde: "Las que cierran más tarde",
  fecha: "Horario especial en una fecha",
  producto: "Precio de un producto",
  promos: "Promos y eventos vigentes",
  cafeterias: "Cafeterías que elijo o filtro",
};

/** Más de cinco renglones ya no se leen en el celular. */
export const MAX_LIST = 5;

export interface ListCafe {
  id: string;
  name: string;
  neighborhood: string | null;
  city: string;
  priceLevel: number | null;
  hours: OpeningShift[];
  specialDays: SpecialDay[];
  highlights: string[];
  happenings: PostHappening[];
  menu: PostMenuItem[];
}

/** Filtros que se suman entre sí. Vacío o 0 = sin filtrar. */
export interface ListFilters {
  place: string;
  highlight: string;
  maxPrice: number;
}

export interface ListOptions extends ListFilters {
  kind: ListKind;
  day: Weekday;
  /** "AAAA-MM-DD", para `fecha`. */
  date: string;
  /** Lo que se busca en los menús, para `producto`. */
  product: string;
}

export const NO_FILTERS: ListFilters = { place: "", highlight: "", maxPrice: 0 };

export interface ListEntry {
  id: string;
  name: string;
  place: string;
  /** "7 a.m." o "$45"; vacío cuando la lista no trae un dato. */
  value: string;
}

/** "07:00" → "7 a.m.", "07:30" → "7:30 a.m." */
const shortTime = (hhmm: string) => formatTime(hhmm).replace(":00", "");

/** Cierre en minutos desde el inicio del día; el que cruza la medianoche cuenta como más tarde. */
const closing = (s: OpeningShift) => parseTime(s.closesAt) + (parseTime(s.closesAt) <= parseTime(s.opensAt) ? 24 * 60 : 0);

export const placeOf = (cafe: Pick<ListCafe, "neighborhood" | "city">) => cafe.neighborhood ?? cafe.city;

/** Las fechas con horario especial capturado en alguna cafetería, en orden. */
export const specialDates = (cafes: readonly ListCafe[]) => [...new Set(cafes.flatMap((c) => c.specialDays.map((d) => d.date)))].sort();

/** Un renglón de la lista y su lugar en el orden; vacío si la cafetería no tiene ese dato. */
function rowsFor(cafe: ListCafe, { kind, day, date, product }: ListOptions): { order: number; item: ListEntry }[] {
  const row = (order: number, value: string) => [{ order, item: { id: cafe.id, name: cafe.name, place: placeOf(cafe), value } }];
  if (kind === "cafeterias") return row(0, "");
  if (kind === "producto") {
    const wanted = normalizeText(product);
    if (!wanted) return [];
    const [best] = cafe.menu
      .flatMap((i) => (i.priceMxn !== null && normalizeText(i.name).includes(wanted) ? [{ name: i.name, price: i.priceMxn }] : []))
      .sort((a, b) => a.price - b.price);
    return best ? [{ order: best.price, item: { id: cafe.id, name: cafe.name, place: best.name, value: formatMxn(best.price) } }] : [];
  }
  if (kind === "promos") {
    return cafe.happenings.map((h) => ({
      order: 0,
      item: { id: h.id, name: h.title, place: `${cafe.name} · ${happeningWhen(h)}`, value: h.priceMxn === null ? "" : formatMxn(h.priceMxn) },
    }));
  }
  if (kind === "fecha") {
    const special = specialDayOn(cafe.specialDays, date);
    if (!special) return [];
    const hours = special.ranges.map((r) => `${shortTime(r.opensAt)} – ${shortTime(r.closesAt)}`).join(", ");
    // Primero las que sí abren.
    return row(hours ? 0 : 1, hours || "Cerrado");
  }
  const shifts = cafe.hours.filter((h) => h.weekday === day);
  if (shifts.length === 0) return [];
  if (kind === "temprano") {
    const first = shifts.reduce((a, b) => (parseTime(b.opensAt) < parseTime(a.opensAt) ? b : a));
    return row(parseTime(first.opensAt), shortTime(first.opensAt));
  }
  const last = shifts.reduce((a, b) => (closing(b) > closing(a) ? b : a));
  return row(-closing(last), shortTime(last.closesAt));
}

/** Candidatas que pasan los filtros, en el orden en que convienen para esa lista. */
export function listCandidates(cafes: readonly ListCafe[], options: ListOptions): ListEntry[] {
  const { place, highlight, maxPrice } = options;
  return cafes
    .filter(
      (c) =>
        (!place || placeOf(c) === place) &&
        (!highlight || c.highlights.includes(highlight)) &&
        (!maxPrice || (c.priceLevel !== null && c.priceLevel <= maxPrice)),
    )
    .flatMap((cafe) => rowsFor(cafe, options))
    .sort((a, b) => a.order - b.order || a.item.name.localeCompare(b.item.name, "es"))
    .map(({ item }) => item);
}

export function defaultListTitle({ kind, day, date, product, place, highlight }: ListOptions): string {
  if (kind === "temprano") return `${DAY_NAME[day]} tempranero`;
  if (kind === "tarde") return `${DAY_NAME[day]} de desvelo`;
  if (kind === "fecha" && date) return `¿Quién abre el ${formatShortDate(date)}?`;
  if (kind === "producto" && product.trim()) return `¿Dónde hay ${product.trim().toLowerCase()}?`;
  if (kind === "promos") return "Para antojarse";
  return [highlight, place].filter(Boolean).join(" en ") || "Para tu lista";
}

export function buildListCaption(title: string, entries: readonly ListEntry[], { kind, date }: Pick<ListOptions, "kind" | "date">, url: string): string {
  const verb = kind === "temprano" ? "abre " : kind === "tarde" ? "cierra " : "";
  const when = kind === "fecha" && date ? `${DAY_NAME[weekdayOf(date) as Weekday]} ${formatShortDate(date)}` : "";
  return [
    [`${title} ☕`, when].filter(Boolean).join("\n"),
    entries.map((e, i) => `${i + 1}. ${[e.name, e.place].filter(Boolean).join(", ")}${e.value ? ` (${verb}${e.value})` : ""}`).join("\n"),
    `Mira cuál te queda cerca en ${url.replace(/^https?:\/\//, "")} (link en la bio)`,
    "#Matchamoros #Matamoros #CaféEnMatamoros",
  ].join("\n\n");
}
