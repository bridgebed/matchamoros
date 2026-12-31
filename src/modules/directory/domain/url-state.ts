import { parseWindow, serializeWindow, type HoursWindow } from "./hours-window";

/**
 * Búsqueda, filtros y vista del directorio guardados en la dirección (?q=&f=&h=&km=&vista=mapa),
 * para que al volver de una ficha regreses con lo mismo que tenías.
 */
export interface DirectoryUrlState {
  text: string;
  filterIds: string[];
  hours: HoursWindow | null;
  maxKm: number | null;
  /** En el celular: lista (por defecto) o mapa a pantalla completa. */
  view: DirectoryView;
}

export type DirectoryView = "lista" | "mapa";

/** Distancias máximas que se pueden elegir en el directorio. */
export const DISTANCE_OPTIONS_KM = [1, 3, 5, 10] as const;

export const EMPTY_URL_STATE: DirectoryUrlState = { text: "", filterIds: [], hours: null, maxKm: null, view: "lista" };

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Lee el estado de los parámetros de la página. Ignora lo que no tenga forma válida. */
export function parseDirectoryParams(params: RawParams): DirectoryUrlState {
  const text = (first(params.q) ?? "").slice(0, 100);
  const filterIds = [...new Set((first(params.f) ?? "").split(",").map((s) => s.trim()).filter(Boolean))];
  const km = Number(first(params.km));
  return {
    text,
    filterIds,
    hours: parseWindow(first(params.h)),
    maxKm: (DISTANCE_OPTIONS_KM as readonly number[]).includes(km) ? km : null,
    view: first(params.vista) === "mapa" ? "mapa" : "lista",
  };
}

/** "?q=matcha&f=abierto,precio-2&h=5-1900-2100&km=3&vista=mapa", o "" si no hay nada que guardar. */
export function serializeDirectoryParams({ text, filterIds, hours, maxKm, view }: DirectoryUrlState): string {
  const params = new URLSearchParams();
  if (text.trim()) params.set("q", text.trim());
  if (filterIds.length) params.set("f", [...filterIds].sort().join(","));
  if (hours) params.set("h", serializeWindow(hours));
  if (maxKm !== null) params.set("km", String(maxKm));
  if (view === "mapa") params.set("vista", "mapa");
  const query = params.toString();
  return query ? `?${query}` : "";
}
