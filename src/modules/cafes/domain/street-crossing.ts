import { distanceKm, type LatLng } from "@/shared/lib/geo";

export type Line = LatLng[];

/** Una avenida de dos sentidos viene como dos líneas y la calle que llega a ella puede tocar solo una. */
const TOUCH_KM = 0.04;
/** Más separadas que esto no son las dos esquinas de una cuadra, sino calles con el mismo nombre en otra colonia. */
const MAX_BLOCK_KM = 1.5;

const midpoint = (a: LatLng, b: LatLng): LatLng => ({ lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 });

const segments = (line: Line) => line.slice(1).map((end, i) => [line[i], end] as const);

/** Punto del tramo más cercano a `p`. A esta escala basta con tratar el mapa como plano. */
function closestOnSegment(p: LatLng, [a, b]: readonly [LatLng, LatLng]): LatLng {
  const k = Math.cos((p.lat * Math.PI) / 180);
  const dx = (b.lng - a.lng) * k;
  const dy = b.lat - a.lat;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.min(1, Math.max(0, ((p.lng - a.lng) * k * dx + (p.lat - a.lat) * dy) / length));
  return { lat: a.lat + t * dy, lng: a.lng + t * (b.lng - a.lng) };
}

function intersection([a, b]: readonly [LatLng, LatLng], [c, d]: readonly [LatLng, LatLng]): LatLng | null {
  const cross = (b.lng - a.lng) * (d.lat - c.lat) - (b.lat - a.lat) * (d.lng - c.lng);
  if (cross === 0) return null;
  const t = ((c.lng - a.lng) * (d.lat - c.lat) - (c.lat - a.lat) * (d.lng - c.lng)) / cross;
  const u = ((c.lng - a.lng) * (b.lat - a.lat) - (c.lat - a.lat) * (b.lng - a.lng)) / cross;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { lat: a.lat + t * (b.lat - a.lat), lng: a.lng + t * (b.lng - a.lng) } : null;
}

/** Puntos de `street` donde cruza, o casi toca, alguna línea de `other`. */
function crossings(street: Line[], other: Line[]): LatLng[] {
  return street.flatMap(segments).flatMap((own) =>
    other.flatMap(segments).flatMap((theirs) => {
      const exact = intersection(own, theirs);
      if (exact) return [exact];
      const near = [
        ...theirs.map((p) => ({ on: closestOnSegment(p, own), from: p })),
        ...own.map((p) => ({ on: p, from: closestOnSegment(p, theirs) })),
      ];
      return near.filter(({ on, from }) => distanceKm(on, from) <= TOUCH_KM).map(({ on }) => on);
    }),
  );
}

/**
 * Punto de una calle según las que cruza: a media cuadra si son dos, la esquina si es una
 * (o si solo una de las dos aparece en el mapa). `null` si no se cruzan.
 */
export function locateOnStreet(street: Line[], crossStreets: Line[][]): LatLng | null {
  const [first = [], second = []] = crossStreets.map((lines) => crossings(street, lines)).filter((found) => found.length > 0);
  if (second.length === 0) return first[0] ?? null;
  const pairs = first.flatMap((a) => second.map((b) => ({ a, b, km: distanceKm(a, b) })));
  const block = pairs.reduce((best, pair) => (pair.km < best.km ? pair : best));
  return block.km <= MAX_BLOCK_KM ? midpoint(block.a, block.b) : null;
}
