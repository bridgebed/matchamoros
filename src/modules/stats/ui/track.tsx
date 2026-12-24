"use client";

import { useEffect } from "react";
import type { CafeEvent } from "../domain/stats";

/** Cuenta algo en la ficha, una sola vez por visita al sitio. `sendBeacon` alcanza a salir aunque se abra otra app. */
export function trackCafe(cafeId: string, event: CafeEvent) {
  const key = `matchamoros:stats:${event}:${cafeId}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // Sin almacenamiento (modo privado estricto) se cuenta de todos modos.
  }
  navigator.sendBeacon?.("/api/estadisticas", JSON.stringify({ cafeId, event }));
}

export function TrackView({ cafeId }: { cafeId: string }) {
  useEffect(() => trackCafe(cafeId, "view"), [cafeId]);
  return null;
}
