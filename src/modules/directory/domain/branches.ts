import { distanceKm } from "./geo";
import type { DirectoryCafe } from "./types";

/** Las demás sucursales publicadas de la misma marca, de la más cercana a esta a la más lejana. */
export function otherBranches(cafe: DirectoryCafe, cafes: readonly DirectoryCafe[]): DirectoryCafe[] {
  if (cafe.brandId === null) return [];
  return cafes
    .filter((c) => c.brandId === cafe.brandId && c.id !== cafe.id)
    .sort((a, b) => distanceKm(cafe, a) - distanceKm(cafe, b));
}
