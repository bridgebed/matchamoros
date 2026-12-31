import type { LatLng } from "@/shared/lib/geo";
import { NOMINATIM_PAUSE_MS, searchStreets, type PlaceResult } from "@/shared/lib/nominatim";
import type { MapsAddress } from "../domain/maps-address";
import { locateOnStreet } from "../domain/street-crossing";

const pause = () => new Promise((resolve) => setTimeout(resolve, NOMINATIM_PAUSE_MS));

/**
 * Busca en el mapa una dirección de Google Maps. OpenStreetMap no la entiende completa, así que se
 * busca cada calle por separado: con las que cruza se saca la cuadra; sin ellas, solo la calle.
 */
export async function locateAddress(address: MapsAddress): Promise<{ point: LatLng | null; places: PlaceResult[] }> {
  const areas = [address.postalCode, address.city ?? "Matamoros"].filter((area) => area !== null);
  let area = areas[0];
  let streets = await searchStreets(`${address.street}, ${area}`);
  if (streets.length === 0 && areas.length > 1) {
    area = areas[1];
    await pause();
    streets = await searchStreets(`${address.street}, ${area}`);
  }
  // Cada calle viene en muchos tramos: para elegir de la lista basta uno por zona.
  const places = [...new Map(streets.map(({ place }) => [`${place.name}|${place.detail}`, place])).values()].slice(0, 8);
  if (streets.length === 0) return { point: null, places };

  const crossing = [];
  for (const name of address.crossStreets) {
    await pause();
    crossing.push((await searchStreets(`${name}, ${area}`)).map(({ line }) => line));
  }
  return { point: locateOnStreet(streets.map(({ line }) => line), crossing), places };
}
