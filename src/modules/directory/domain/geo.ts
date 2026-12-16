import type { LatLng } from "./types";

const EARTH_RADIUS_KM = 6371;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Distancia en línea recta (haversine), en km. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** "350 m", "1.2 km", "15 km" */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

/** Enlaces para abrir la ruta en la app de mapas del celular. */
export function directionsLinks(to: LatLng) {
  return {
    google: `https://www.google.com/maps/dir/?api=1&destination=${to.lat},${to.lng}`,
    waze: `https://waze.com/ul?ll=${to.lat},${to.lng}&navigate=yes`,
  };
}
