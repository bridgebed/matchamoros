import { withoutHouseNumber } from "@/shared/lib/nominatim";

/** Dirección como la escribe Google Maps, separada en lo que se guarda y lo que sirve para buscarla. */
export interface MapsAddress {
  /** Tal como se guarda en la ficha: calle, número y entre qué calles está. */
  address: string;
  neighborhood: string | null;
  city: string | null;
  postalCode: string | null;
  /** La calle sin número, para buscarla en el mapa. */
  street: string;
  /** Calles con las que cruza: dos si dice "entre", una si dice "esquina". */
  crossStreets: string[];
}

const POSTAL_CODE = /^(?:c\.?\s*p\.?\s*)?(\d{5})(?:\s+(.*))?$/i;
const BETWEEN = /^(.+?)[\s,]+entre\s+(.+?)\s+[ye]\s+([^,]+)/i;
const CORNER = /^(.+?)[\s,]+esq(?:uina)?\b\.?(?:\s+con)?\s+([^,]+)/i;
const STARTS_WITH_CROSSING = /^(?:entre|esq(?:uina)?)\b/i;

/** "6" → "Calle 6": en "entre Calle 5 y 6" la segunda viene sin decir que es calle. */
const asStreet = (name: string) => (/^\d+$/.test(name.trim()) ? `Calle ${name.trim()}` : name.trim());

/**
 * Lee "Calle 6 120, Centro, 87300 Heroica Matamoros, Tamps." o una calle con "entre X y Y".
 * `named`: el texto empieza con el nombre del lugar, como en los enlaces de Google Maps.
 * Devuelve `null` si no parece una dirección completa: entonces se busca como cualquier lugar.
 */
export function parseMapsAddress(text: string, { named = false } = {}): MapsAddress | null {
  const parts = text.split(",").map((part) => part.trim()).filter(Boolean);
  if (named) parts.shift();
  const postalIndex = parts.findLastIndex((part) => POSTAL_CODE.test(part));
  if (postalIndex === 0) return null;

  const postal = postalIndex > 0 ? POSTAL_CODE.exec(parts[postalIndex]) : null;
  const place = postal ? parts.slice(0, postalIndex) : parts;
  const last = place.at(-1) ?? "";
  const neighborhood = postal && place.length > 1 && !STARTS_WITH_CROSSING.test(last) ? last : null;
  const address = (neighborhood ? place.slice(0, -1) : place).join(", ");

  const between = BETWEEN.exec(address);
  const corner = between ? null : CORNER.exec(address);
  if (!postal && !between && !corner) return null;

  const street = (between ?? corner)?.[1] ?? address;
  const city = postal ? (postal[2] || parts[postalIndex + 1] || "").replace(/^(?:heroica|h\.)\s+/i, "") : "";
  return {
    // Sin código postal no se distingue la colonia de la ciudad: se guarda solo hasta la primera coma.
    address: postal ? address : (between ?? corner)![0],
    neighborhood,
    city: city || null,
    postalCode: postal?.[1] ?? null,
    street: withoutHouseNumber(street.split(",")[0]),
    crossStreets: (between?.slice(2) ?? corner?.slice(2) ?? []).map(asStreet),
  };
}
