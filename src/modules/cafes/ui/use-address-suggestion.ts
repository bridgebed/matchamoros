"use client";

import { useEffect, useState } from "react";
import type { LatLng } from "@/shared/lib/geo";
import { reverseGeocode, type SuggestedAddress } from "@/shared/lib/nominatim";

/** Espera a que el pin se quede quieto antes de preguntar (Nominatim pide máximo 1 por segundo). */
const SETTLE_MS = 1100;

/** Lo ya consultado: el formulario no vuelve a preguntar por el punto que se acaba de elegir en el mapa. */
const cache = new Map<string, SuggestedAddress | null>();
const keyOf = (point: LatLng) => `${point.lat},${point.lng}`;

/** Dirección sugerida para el punto del pin. `null` mientras no hay punto o no se encontró. */
export function useAddressSuggestion(point: LatLng | null) {
  // Solo avisa que llegó una respuesta; lo que se muestra sale del caché, siempre del punto actual.
  const [, setAnswered] = useState("");
  const key = point ? keyOf(point) : null;

  useEffect(() => {
    if (!point || cache.has(keyOf(point))) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      reverseGeocode(point, controller.signal)
        .catch(() => null)
        .then((suggestion) => {
          if (controller.signal.aborted) return;
          cache.set(keyOf(point), suggestion);
          setAnswered(keyOf(point));
        });
    }, SETTLE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [point]);

  return { suggestion: key ? (cache.get(key) ?? null) : null, loading: key !== null && !cache.has(key) };
}
