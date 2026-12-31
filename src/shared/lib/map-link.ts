import type { LatLng } from "./geo";

/** Dominios que se siguen al abrir un enlace corto; el servidor no consulta ninguno más. */
const SHORT_HOSTS = ["maps.app.goo.gl", "goo.gl"];
const isGoogleHost = (host: string) => /^(www\.|maps\.)?google\.(com|com\.mx)$/.test(host);

const NUMBER = String.raw`(-?\d{1,3}\.\d+)`;
const PAIR = new RegExp(String.raw`^\(?\s*${NUMBER}\s*,\s*${NUMBER}\s*\)?$`);

function toPoint(lat: string, lng: string): LatLng | null {
  const point = { lat: Number(lat), lng: Number(lng) };
  return Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180 ? point : null;
}

const parsePair = (text: string) => {
  const match = PAIR.exec(text.trim());
  return match ? toPoint(match[1], match[2]) : null;
};

/** Primer enlace del texto: al compartir desde Google Maps viene junto al nombre del lugar. */
export function findUrl(text: string): URL | null {
  const match = /https?:\/\/\S+/.exec(text);
  return match && URL.canParse(match[0]) ? new URL(match[0]) : null;
}

export const isShortMapLink = (url: URL) => url.protocol === "https:" && SHORT_HOSTS.includes(url.hostname);

/**
 * Punto exacto de unas coordenadas ("25.87, -97.50") o de un enlace largo de Google Maps.
 * El del lugar (`!3d…!4d…`) va antes que `@…`, que es solo el centro de la pantalla.
 */
export function parseMapPoint(text: string): LatLng | null {
  const url = findUrl(text);
  if (!url) return parsePair(text);
  if (!isGoogleHost(url.hostname)) return null;
  const path = decodeURIComponent(url.pathname);
  const place = [...path.matchAll(new RegExp(`!3d${NUMBER}!4d${NUMBER}`, "g"))].at(-1);
  if (place) return toPoint(place[1], place[2]);
  for (const key of ["q", "query", "ll", "destination"]) {
    const point = parsePair((url.searchParams.get(key) ?? "").replace(/^loc:/, ""));
    if (point) return point;
  }
  const searched = new RegExp(String.raw`/search/${NUMBER},[+\s]*${NUMBER}`).exec(path);
  if (searched) return toPoint(searched[1], searched[2]);
  const view = new RegExp(`@${NUMBER},${NUMBER}`).exec(path);
  return view ? toPoint(view[1], view[2]) : null;
}

/**
 * Nombre y dirección que trae un enlace largo de Google Maps. El que comparte el celular
 * muchas veces no trae el punto, solo este texto: "Café Uno, Calle 6 120, Centro, 87300 ...".
 */
export function mapLinkLabel(url: URL): string | null {
  if (!isGoogleHost(url.hostname)) return null;
  const place = /\/place\/([^/]+)/.exec(url.pathname)?.[1];
  const label = place ? decodeURIComponent(place.replaceAll("+", " ")) : url.searchParams.get("q");
  return label && !parsePair(label) ? label : null;
}

/** Enlace para revisar un punto en Google Maps, donde también hay satélite y Street View. */
export const googleMapsUrl = ({ lat, lng }: LatLng) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
