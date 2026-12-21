"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_CENTER } from "@/shared/lib/config";
import type { LatLng } from "../domain/types";

export type OriginSource = "default" | "gps" | "manual";

/**
 * Desde dónde se miden las distancias: tu ubicación si la compartes, un punto que
 * elegiste en el mapa o el centro de Matamoros. Si ya diste permiso antes, se usa sola.
 */
export function useOrigin() {
  const [origin, setOrigin] = useState<LatLng>(DEFAULT_CENTER);
  const [source, setSource] = useState<OriginSource>("default");
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setMessage("Tu navegador no comparte ubicación. Elige tu punto en el mapa.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        setMessage(null);
        setOrigin({ lat: coords.latitude, lng: coords.longitude });
        setSource("gps");
      },
      () => {
        setLocating(false);
        setMessage("No pudimos usar tu ubicación. Puedes elegir tu punto en el mapa.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  useEffect(() => {
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((status) => {
        if (status.state === "granted") locate();
      })
      .catch(() => undefined);
  }, [locate]);

  const pick = useCallback((point: LatLng) => {
    setOrigin(point);
    setSource("manual");
    setMessage(null);
  }, []);

  return { origin, source, locating, message, locate, pick };
}

export const ORIGIN_LABELS: Record<OriginSource, string> = {
  gps: "Cerca de ti",
  manual: "Desde el punto que elegiste",
  default: "Desde el centro de Matamoros",
};
