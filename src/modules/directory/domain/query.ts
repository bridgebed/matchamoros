import type { LocalMoment } from "@/modules/cafes/domain";
import { passesFilters, type FilterSpec } from "./filters";
import { distanceKm } from "./geo";
import { withMenuOn } from "./menu";
import { matchesQuery } from "./search";
import type { DirectoryCafe, LatLng } from "./types";

export interface DirectoryQuery {
  text: string;
  filters: FilterSpec[];
  origin: LatLng;
  /** null = sin límite. */
  maxKm: number | null;
  now: LocalMoment;
}

export interface DirectoryResult {
  cafe: DirectoryCafe;
  distanceKm: number;
}

/** Ninguna cafetería tiene ese texto, sin contar filtros ni distancia: lo que falta en el directorio. */
export const isEmptySearch = (cafes: DirectoryCafe[], text: string, now: LocalMoment) =>
  !cafes.some((cafe) => cafe.status !== "closed" && matchesQuery(withMenuOn(cafe, now.date), text));

/** Busca, filtra y ordena por cercanía. Función pura: se prueba sin navegador ni base de datos. */
export function runDirectoryQuery(cafes: DirectoryCafe[], query: DirectoryQuery): DirectoryResult[] {
  return cafes
    .filter((cafe) => cafe.status !== "closed")
    .map((cafe) => ({ cafe: withMenuOn(cafe, query.now.date), distanceKm: distanceKm(query.origin, cafe) }))
    .filter((r) => query.maxKm === null || r.distanceKm <= query.maxKm)
    .filter((r) => matchesQuery(r.cafe, query.text))
    .filter((r) => passesFilters(r.cafe, query.filters, { now: query.now }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}
