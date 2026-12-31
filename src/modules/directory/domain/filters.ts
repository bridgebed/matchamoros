import { isOpenAtMoment, type LocalMoment } from "@/modules/cafes/domain";
import { isHappeningToday } from "@/modules/happenings/domain";
import { normalizeText } from "./search";
import type { DirectoryAttribute, DirectoryCafe, DirectoryCategory } from "./types";

export interface FilterContext {
  now: LocalMoment;
}

/**
 * Un filtro del directorio. Agregar uno nuevo es agregar un FilterSpec,
 * sin tocar el buscador (abierto/cerrado).
 */
export interface FilterSpec {
  id: string;
  label: string;
  group: "estado" | "precio" | "bebida" | "amenidad";
  test: (cafe: DirectoryCafe, ctx: FilterContext) => boolean;
}

export const isOpenNow = (cafe: DirectoryCafe, now: LocalMoment) =>
  cafe.status === "active" && isOpenAtMoment(cafe.hours, now, cafe.specialDays);

const happeningTodayFilter: FilterSpec = {
  id: "hoy",
  label: "Evento o promo hoy",
  group: "estado",
  test: (cafe, ctx) => cafe.happenings.some((h) => isHappeningToday(h, ctx.now)),
};

const PRICE_LABELS = ["$", "$$", "$$$", "$$$$"];

export const OPEN_NOW_ID = "abierto";

const openNowFilter: FilterSpec = {
  id: OPEN_NOW_ID,
  label: "Abierto ahora",
  group: "estado",
  test: (cafe, ctx) => isOpenNow(cafe, ctx.now),
};

const priceFilters: FilterSpec[] = PRICE_LABELS.map((label, i) => ({
  id: `precio-${i + 1}`,
  label,
  group: "precio",
  test: (cafe) => cafe.priceLevel === i + 1,
}));

/** Matcha merece su propio filtro: lo buscamos también por nombre o etiqueta. */
const matchaFilter: FilterSpec = {
  id: "bebida-matcha",
  label: "Matcha",
  group: "bebida",
  test: (cafe) => cafe.menu.some((m) => normalizeText([m.name, ...m.tags].join(" ")).includes("matcha")),
};

/** Construye los filtros a partir de los datos (categorías y atributos), no de código fijo. */
export function buildFilters(categories: DirectoryCategory[], attributes: DirectoryAttribute[]): FilterSpec[] {
  const drinkFilters: FilterSpec[] = categories
    .filter((c) => c.parentKey === "bebidas")
    .map((c) => ({
      id: `bebida-${c.key}`,
      label: c.label,
      group: "bebida",
      test: (cafe) => cafe.menu.some((m) => m.categoryKey === c.key),
    }));

  const amenityFilters: FilterSpec[] = attributes
    .filter((a) => a.type === "boolean")
    .map((a) => ({
      id: `amenidad-${a.key}`,
      label: a.label,
      group: "amenidad",
      test: (cafe) => cafe.attributes[a.key] === true,
    }));

  return [openNowFilter, happeningTodayFilter, ...priceFilters, matchaFilter, ...drinkFilters, ...amenityFilters];
}

/**
 * Filtros activos: dentro de un mismo grupo basta con cumplir uno (precio $ o $$);
 * entre grupos se deben cumplir todos (precio y amenidad).
 */
export function passesFilters(cafe: DirectoryCafe, active: FilterSpec[], ctx: FilterContext): boolean {
  const byGroup = new Map<string, FilterSpec[]>();
  for (const f of active) byGroup.set(f.group, [...(byGroup.get(f.group) ?? []), f]);
  // Bebidas y amenidades se piden todas (quiero wifi Y terraza); precio es "cualquiera de".
  for (const [group, specs] of byGroup) {
    const ok = group === "precio" ? specs.some((f) => f.test(cafe, ctx)) : specs.every((f) => f.test(cafe, ctx));
    if (!ok) return false;
  }
  return true;
}
