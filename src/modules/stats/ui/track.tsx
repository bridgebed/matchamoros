"use client";

import { useEffect } from "react";
import type { SearchEvent } from "../domain/search-stats";
import type { CafeEvent } from "../domain/stats";

/** Avisa una sola vez por visita al sitio. `sendBeacon` alcanza a salir aunque se abra otra app. */
function trackOnce(id: string, body: object) {
  const key = `matchamoros:stats:${id}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // Sin almacenamiento (modo privado estricto) se cuenta de todos modos.
  }
  navigator.sendBeacon?.("/api/estadisticas", JSON.stringify(body));
}

/** Cuenta algo en la ficha. */
export const trackCafe = (cafeId: string, event: CafeEvent) => trackOnce(`${event}:${cafeId}`, { cafeId, event });

/** Cuenta un texto sin resultados (ya pasado por `toCountableSearch`) o el id de un filtro. */
export const trackSearch = (event: SearchEvent, term: string) => trackOnce(`${event}:${term}`, { event, term });

export function TrackView({ cafeId }: { cafeId: string }) {
  useEffect(() => trackCafe(cafeId, "view"), [cafeId]);
  return null;
}
