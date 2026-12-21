/**
 * Búsqueda y filtros del directorio guardados en la dirección (?q=&f=&km=),
 * para que al volver de una ficha regreses con lo mismo que tenías.
 */
export interface DirectoryUrlState {
  text: string;
  filterIds: string[];
  maxKm: number | null;
}

/** Distancias máximas que se pueden elegir en el directorio. */
export const DISTANCE_OPTIONS_KM = [1, 3, 5, 10] as const;

export const EMPTY_URL_STATE: DirectoryUrlState = { text: "", filterIds: [], maxKm: null };

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Lee el estado de los parámetros de la página. Ignora lo que no tenga forma válida. */
export function parseDirectoryParams(params: RawParams): DirectoryUrlState {
  const text = (first(params.q) ?? "").slice(0, 100);
  const filterIds = [...new Set((first(params.f) ?? "").split(",").map((s) => s.trim()).filter(Boolean))];
  const km = Number(first(params.km));
  return { text, filterIds, maxKm: (DISTANCE_OPTIONS_KM as readonly number[]).includes(km) ? km : null };
}

/** "?q=matcha&f=abierto,precio-2&km=3", o "" si no hay nada que guardar. */
export function serializeDirectoryParams({ text, filterIds, maxKm }: DirectoryUrlState): string {
  const params = new URLSearchParams();
  if (text.trim()) params.set("q", text.trim());
  if (filterIds.length) params.set("f", [...filterIds].sort().join(","));
  if (maxKm !== null) params.set("km", String(maxKm));
  const query = params.toString();
  return query ? `?${query}` : "";
}
