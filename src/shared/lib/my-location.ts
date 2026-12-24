import type { LatLng } from "./geo";

export type LocationResult =
  | { ok: true; point: LatLng; accuracyM: number }
  | { ok: false; reason: "unsupported" | "denied" | "unavailable" };

/** Qué hacer cuando no se obtuvo la ubicación; cada pantalla agrega su alternativa (mover el pin, elegir en el mapa). */
export const LOCATION_ERRORS: Record<Extract<LocationResult, { ok: false }>["reason"], string> = {
  unsupported: "Este navegador no comparte tu ubicación.",
  denied: "La ubicación está bloqueada. Permítela en los ajustes del navegador para este sitio y revisa que el navegador tenga ese permiso en tu celular.",
  unavailable: "Tu celular no encontró dónde estás. Revisa que la ubicación esté encendida e intenta de nuevo.",
};

const ask = (options: PositionOptions) =>
  new Promise<GeolocationPosition>((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, options));

const isDenied = (error: unknown) => (error as GeolocationPositionError).code === 1;

/**
 * Tu ubicación actual. Primero con GPS; si no responde a tiempo (pasa mucho bajo techo),
 * con la aproximada de wifi y antenas, que casi siempre está disponible.
 */
export async function getMyLocation(): Promise<LocationResult> {
  if (!navigator.geolocation) return { ok: false, reason: "unsupported" };
  try {
    const { coords } = await ask({ enableHighAccuracy: true, timeout: 8000, maximumAge: 10_000 }).catch((error) => {
      if (isDenied(error)) throw error;
      return ask({ enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 });
    });
    return { ok: true, point: { lat: coords.latitude, lng: coords.longitude }, accuracyM: coords.accuracy };
  } catch (error) {
    return { ok: false, reason: isDenied(error) ? "denied" : "unavailable" };
  }
}
