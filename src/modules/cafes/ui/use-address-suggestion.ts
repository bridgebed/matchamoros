"use client";

import { useEffect, useState } from "react";
import type { LatLng } from "@/shared/lib/geo";
import { reverseGeocode, type SuggestedAddress } from "@/shared/lib/reverse-geocode";

/** Espera a que el pin se quede quieto antes de preguntar (Nominatim pide máximo 1 por segundo). */
const SETTLE_MS = 1100;

/** Dirección sugerida para el punto del pin. `null` mientras no hay punto o no se encontró. */
export function useAddressSuggestion(point: LatLng | null) {
  const [suggestion, setSuggestion] = useState<SuggestedAddress | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!point) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      reverseGeocode(point, controller.signal)
        .then(setSuggestion)
        .catch(() => {
          if (!controller.signal.aborted) setSuggestion(null);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, SETTLE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [point]);

  return { suggestion, loading };
}
