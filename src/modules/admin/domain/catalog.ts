import type { OpeningShift, ProfileGapKey, SpecialDay } from "@/modules/cafes/domain";
import type { Happening } from "@/modules/happenings/domain";
import { normalizeText } from "@/shared/lib/text";

/** Una cafetería con todo lo que el panel revisa. Incluye las ocultas y las cerradas. */
export interface AdminCafe {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  address: string | null;
  neighborhood: string | null;
  city: string;
  instagram: string | null;
  priceLevel: number | null;
  status: "active" | "temporarily_closed" | "closed";
  isPublished: boolean;
  hours: OpeningShift[];
  /** De hoy en adelante, en orden. */
  specialDays: SpecialDay[];
  /** Características marcadas, p. ej. "Wifi". */
  highlights: string[];
  /** Lo que hoy se puede pedir, con su precio más bajo. */
  menu: { id: string; name: string; priceMxn: number | null; seasonal: boolean }[];
  hasMenu: boolean;
  hasLocation: boolean;
  /** Lo que le falta a su ficha. */
  gaps: ProfileGapKey[];
  photos: { id: string; url: string }[];
  /** Solo los que el público puede ver. */
  happenings: Happening[];
}

/** Un renglón de la lista de cafeterías. */
export interface CafeListItem {
  id: string;
  name: string;
  place: string;
  photoUrl: string | null;
  isPublished: boolean;
  status: AdminCafe["status"];
  /** Lo que le falta a su ficha. A las que ya cerraron no se les pide nada. */
  gaps: ProfileGapKey[];
}

export const toListItem = (c: AdminCafe): CafeListItem => ({
  id: c.id,
  name: c.name,
  place: c.neighborhood ?? c.city,
  photoUrl: c.photos[0]?.url ?? null,
  isPublished: c.isPublished,
  status: c.status,
  gaps: c.status === "closed" ? [] : c.gaps,
});

export const CAFE_VIEWS = ["todas", "pendientes", "ocultas"] as const;
export type CafeView = (typeof CAFE_VIEWS)[number];

export const inView = (cafe: CafeListItem, view: CafeView) =>
  view === "todas" || (view === "ocultas" ? !cafe.isPublished : cafe.gaps.length > 0);

/** Las que coinciden con la vista, el dato que falta y lo que se escribió, sin importar acentos. En "pendientes", primero las que tienen más. */
export function filterCafes(
  cafes: readonly CafeListItem[],
  { view, gap, query }: { view: CafeView; gap: ProfileGapKey | ""; query: string },
): CafeListItem[] {
  const wanted = normalizeText(query);
  return cafes
    .filter((c) => inView(c, view) && (!gap || c.gaps.includes(gap)) && normalizeText(`${c.name} ${c.place}`).includes(wanted))
    .sort((a, b) => (view === "pendientes" ? b.gaps.length - a.gaps.length : 0) || a.name.localeCompare(b.name, "es"));
}
