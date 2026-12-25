"use client";

/**
 * Recuerda desde qué punto del directorio abriste una ficha (dirección con filtros
 * y altura de la página), para regresar ahí y no al inicio sin filtros.
 */
const KEY = "directorio:regreso";

interface ReturnPlace {
  url: string;
  scrollY: number;
  slug: string;
}

function read(): ReturnPlace | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ReturnPlace) : null;
  } catch {
    return null;
  }
}

/** Llamar justo antes de ir a la ficha de `slug` desde el directorio. */
export function rememberDirectoryPlace(slug: string) {
  try {
    const place: ReturnPlace = { url: location.pathname + location.search, scrollY: window.scrollY, slug };
    sessionStorage.setItem(KEY, JSON.stringify(place));
  } catch {
    // Sin sessionStorage (modo privado estricto): se regresa al inicio, como antes.
  }
}

/** Dirección del directorio a la que regresar desde una ficha. */
export function directoryReturnUrl(): string {
  return read()?.url ?? "/directorio";
}

/** ¿Llegaste a la ficha de `slug` desde el directorio en esta pestaña? */
export function cameFromDirectory(slug: string): boolean {
  return read()?.slug === slug;
}

/** Altura guardada, sin olvidarla. */
export const savedScroll = (): number => read()?.scrollY ?? 0;

/** Altura guardada para la dirección actual del directorio (y la olvida). */
export function takeScrollFor(url: string): number | null {
  const place = read();
  if (!place || place.url !== url) return null;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // nada
  }
  return place.scrollY;
}
