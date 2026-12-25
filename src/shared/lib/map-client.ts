"use client";

import "maplibre-gl/dist/maplibre-gl.css";

/**
 * Carga MapLibre en el navegador con el worker servido desde public/vendor (ver scripts/).
 * Pesa ~300 KB: solo se importa aquí adentro, para que baje cuando de verdad se ve un mapa.
 */
export async function loadMapLibre() {
  const maplibre = await import("maplibre-gl");
  maplibre.setWorkerUrl(`/vendor/maplibre-gl-worker.mjs?v=${maplibre.getVersion()}`);
  return maplibre;
}
