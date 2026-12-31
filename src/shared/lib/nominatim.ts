/**
 * Direcciones con Nominatim (OpenStreetMap): gratis y sin llave. Su política pide máximo
 * una consulta por segundo y prohíbe autocompletar: la dirección de un punto se pide cuando
 * el mapa se queda quieto, y la búsqueda solo al tocar "Buscar", nunca en cada tecla.
 */
import { DEFAULT_CENTER } from "./config";
import type { LatLng } from "./geo";

export interface SuggestedAddress {
  address: string | null;
  neighborhood: string | null;
  city: string | null;
}

interface NominatimAddress {
  house_number?: string;
  road?: string;
  pedestrian?: string;
  neighbourhood?: string;
  suburb?: string;
  quarter?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
}

/** Convierte la respuesta de Nominatim a los campos de la cafetería. */
export function parseNominatim(body: unknown): SuggestedAddress | null {
  const a = (body as { address?: NominatimAddress } | null)?.address;
  if (!a) return null;
  const road = a.road ?? a.pedestrian ?? null;
  const suggestion = {
    address: road ? (a.house_number ? `${road} ${a.house_number}` : road) : null,
    neighborhood: a.neighbourhood ?? a.suburb ?? a.quarter ?? null,
    city: a.city ?? a.town ?? a.village ?? a.municipality ?? null,
  };
  return suggestion.address || suggestion.neighborhood ? suggestion : null;
}

export async function reverseGeocode(point: LatLng, signal?: AbortSignal): Promise<SuggestedAddress | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.search = new URLSearchParams({
    format: "jsonv2",
    lat: String(point.lat),
    lon: String(point.lng),
    zoom: "18",
    addressdetails: "1",
    "accept-language": "es",
  }).toString();
  const response = await fetch(url, { signal });
  if (!response.ok) return null;
  return parseNominatim(await response.json());
}

export interface PlaceResult {
  name: string;
  detail: string;
  point: LatLng;
}

/** Convierte la lista de Nominatim: el nombre y, abajo, lo que ayuda a distinguirlo. Una calle viene en tramos: se queda el primero. */
export function parsePlaces(body: unknown): PlaceResult[] {
  if (!Array.isArray(body)) return [];
  const seen = new Set<string>();
  return (body as { lat?: string; lon?: string; display_name?: string }[]).flatMap((row) => {
    const lat = Number(row.lat);
    const lng = Number(row.lon);
    const [name, ...rest] = (row.display_name ?? "").split(", ");
    const detail = rest.slice(0, 3).map((part) => (/^\d{5}$/.test(part) ? `C.P. ${part}` : part)).join(", ");
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lng) || seen.has(`${name}|${detail}`)) return [];
    seen.add(`${name}|${detail}`);
    return [{ name, detail, point: { lat, lng } }];
  });
}

/** Qué tan lejos del centro se busca, en grados: alcanza para Matamoros, Brownsville y la playa. */
const SEARCH_SPAN = 0.45;

/** "Calle Sexta #120, Centro" → "Calle Sexta, Centro". Conserva los nombres de calle que empiezan con número ("5 de Mayo"). */
export function withoutHouseNumber(query: string): string {
  const street = query.replace(/(?<=\S)\s+(?:#|no\.?\s*)?\d+[a-z]?(?=\s*(?:,|$))/gi, "").trim();
  // En "Calle 6" el número es el nombre.
  return /^(?:c|calle|av|avenida|blvd|boulevard)\.?(?:,|$)/i.test(street) ? query.trim() : street;
}

/** Espera entre dos consultas seguidas. */
export const NOMINATIM_PAUSE_MS = 1100;

/**
 * Busca una calle, colonia o lugar en la zona de Matamoros. OpenStreetMap casi no tiene números
 * exteriores ahí y con uno no encuentra nada: en ese caso se busca otra vez solo la calle.
 */
export async function searchPlaces(query: string): Promise<PlaceResult[]> {
  const found = await queryPlaces(query);
  const street = withoutHouseNumber(query);
  if (found.length > 0 || street === query) return found;
  await new Promise((resolve) => setTimeout(resolve, NOMINATIM_PAUSE_MS));
  return queryPlaces(street);
}

const queryPlaces = async (query: string) => parsePlaces(await fetchSearch(query, { limit: "8" }));

export interface StreetResult {
  place: PlaceResult;
  /** Trazo del tramo en el mapa. */
  line: LatLng[];
}

/** Convierte la lista de Nominatim a tramos de calle con su trazo; lo que no es calle se descarta. */
export function parseStreets(body: unknown): StreetResult[] {
  if (!Array.isArray(body)) return [];
  return (body as { category?: string; geojson?: { type?: string; coordinates?: [number, number][] } }[]).flatMap((row) => {
    const [place] = parsePlaces([row]);
    if (!place || row.category !== "highway" || row.geojson?.type !== "LineString") return [];
    return [{ place, line: (row.geojson.coordinates ?? []).map(([lng, lat]) => ({ lat, lng })) }];
  });
}

/** Todos los tramos de una calle en la zona de Matamoros. Funciona mejor como "calle, código postal". */
export const searchStreets = async (query: string) =>
  parseStreets(await fetchSearch(query, { limit: "40", dedupe: "0", polygon_geojson: "1" }));

async function fetchSearch(query: string, options: Record<string, string>): Promise<unknown> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  const { lat, lng } = DEFAULT_CENTER;
  url.search = new URLSearchParams({
    format: "jsonv2",
    q: query,
    viewbox: [lng - SEARCH_SPAN, lat + SEARCH_SPAN, lng + SEARCH_SPAN, lat - SEARCH_SPAN].join(","),
    bounded: "1",
    ...options,
    "accept-language": "es",
  }).toString();
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Nominatim respondió ${response.status}`);
  return response.json();
}
