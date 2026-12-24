import { DAY_NAME, formatTime, parseTime, type OpeningShift, type Weekday } from "@/modules/cafes/domain";

/** Cómo se arma una lista de cafeterías: con datos del catálogo o eligiendo una por una. */
export type ListKind = "temprano" | "tarde" | "caracteristica" | "mano";

export const LIST_KIND_LABELS: Record<ListKind, string> = {
  temprano: "Las que abren más temprano",
  tarde: "Las que cierran más tarde",
  caracteristica: "Con una característica",
  mano: "Elegidas por mí",
};

/** Más de cinco renglones ya no se leen en el celular. */
export const MAX_LIST = 5;

export interface ListCafe {
  id: string;
  name: string;
  neighborhood: string | null;
  city: string;
  hours: OpeningShift[];
  highlights: string[];
}

export interface ListEntry {
  id: string;
  name: string;
  place: string;
  /** "7 a.m."; vacío cuando la lista no es de horarios. */
  value: string;
}

/** "07:00" → "7 a.m.", "07:30" → "7:30 a.m." */
const shortTime = (hhmm: string) => formatTime(hhmm).replace(":00", "");

/** Cierre en minutos desde el inicio del día; el que cruza la medianoche cuenta como más tarde. */
const closing = (s: OpeningShift) => parseTime(s.closesAt) + (parseTime(s.closesAt) <= parseTime(s.opensAt) ? 24 * 60 : 0);

/** Candidatas en el orden en que convienen para esa lista. */
export function listCandidates(cafes: readonly ListCafe[], options: { kind: ListKind; day: Weekday; highlight: string }): ListEntry[] {
  const entry = (cafe: ListCafe, value = ""): ListEntry => ({ id: cafe.id, name: cafe.name, place: cafe.neighborhood ?? cafe.city, value });
  const { kind, day, highlight } = options;
  if (kind === "mano") return cafes.map((c) => entry(c));
  if (kind === "caracteristica") return cafes.filter((c) => c.highlights.includes(highlight)).map((c) => entry(c));

  return cafes
    .flatMap((cafe) => {
      const shifts = cafe.hours.filter((h) => h.weekday === day);
      if (shifts.length === 0) return [];
      const best =
        kind === "temprano"
          ? shifts.reduce((a, b) => (parseTime(b.opensAt) < parseTime(a.opensAt) ? b : a))
          : shifts.reduce((a, b) => (closing(b) > closing(a) ? b : a));
      return [
        kind === "temprano"
          ? { order: parseTime(best.opensAt), item: entry(cafe, shortTime(best.opensAt)) }
          : { order: -closing(best), item: entry(cafe, shortTime(best.closesAt)) },
      ];
    })
    .sort((a, b) => a.order - b.order || a.item.name.localeCompare(b.item.name, "es"))
    .map(({ item }) => item);
}

export function defaultListTitle({ kind, day, highlight }: { kind: ListKind; day: Weekday; highlight: string }): string {
  if (kind === "temprano") return `${DAY_NAME[day]} tempranero`;
  if (kind === "tarde") return `${DAY_NAME[day]} de desvelo`;
  if (kind === "caracteristica" && highlight) return highlight;
  return "Para tu lista";
}

export function buildListCaption(title: string, entries: readonly ListEntry[], kind: ListKind, url: string): string {
  const verb = kind === "temprano" ? "abre" : "cierra";
  return [
    `${title} ☕`,
    entries.map((e, i) => `${i + 1}. ${e.name}, ${e.place}${e.value ? ` (${verb} ${e.value})` : ""}`).join("\n"),
    `Mira cuál te queda cerca en ${url.replace(/^https?:\/\//, "")} (link en la bio)`,
    "#Matchamoros #Matamoros #CaféEnMatamoros",
  ].join("\n\n");
}
