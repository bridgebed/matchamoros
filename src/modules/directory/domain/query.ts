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
