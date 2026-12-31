import type { LocalMoment } from "@/modules/cafes/domain";
import { isOpenNow } from "./filters";
import type { DirectoryResult } from "./query";

/** Radio por defecto de "Voy a tener suerte" si no hay filtro de distancia. */
export const LUCKY_RADIUS_KM = 5;

export type LuckyPick = { ok: true; result: DirectoryResult } | { ok: false; reason: "none-open" | "none-near" };

/**
 * Elige al azar una cafetería abierta ahora, dentro del radio, entre los
 * resultados ya filtrados. Con `now` en null no pide que esté abierta ahora (ya se filtró por
 * otro horario). `random` se inyecta para poder probarlo.
 */
export function pickLucky(
  results: DirectoryResult[],
  now: LocalMoment | null,
  radiusKm: number = LUCKY_RADIUS_KM,
  random: () => number = Math.random,
): LuckyPick {
  const near = results.filter((r) => r.distanceKm <= radiusKm);
  if (near.length === 0) return { ok: false, reason: "none-near" };
  const open = now === null ? near : near.filter((r) => isOpenNow(r.cafe, now));
  if (open.length === 0) return { ok: false, reason: "none-open" };
  return { ok: true, result: open[Math.min(open.length - 1, Math.floor(random() * open.length))] };
}
