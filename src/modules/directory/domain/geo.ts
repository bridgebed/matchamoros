import type { LatLng } from "./types";

export { distanceKm, formatDistance } from "@/shared/lib/geo";

/** Enlaces para abrir la ruta en la app de mapas del celular. */
export function directionsLinks(to: LatLng) {
  return {
    google: `https://www.google.com/maps/dir/?api=1&destination=${to.lat},${to.lng}`,
    waze: `https://waze.com/ul?ll=${to.lat},${to.lng}&navigate=yes`,
  };
}
