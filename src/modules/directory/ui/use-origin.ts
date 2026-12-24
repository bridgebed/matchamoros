"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_CENTER } from "@/shared/lib/config";
import { getMyLocation, LOCATION_ERRORS } from "@/shared/lib/my-location";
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

  const locate = useCallback(async () => {
    setLocating(true);
    setMessage(null);
    const result = await getMyLocation();
    setLocating(false);
    if (!result.ok) {
      setMessage(`${LOCATION_ERRORS[result.reason]} También puedes elegir tu punto en el mapa.`);
      return;
    }
    setOrigin(result.point);
    setSource("gps");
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
