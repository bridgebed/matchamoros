/**
 * Dirección aproximada de un punto, con Nominatim (OpenStreetMap): gratis y sin llave.
 * Su política pide máximo una consulta por segundo; quien lo llama espera a que el
 * mapa se quede quieto antes de preguntar.
 */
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
