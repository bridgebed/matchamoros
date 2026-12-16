"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { getVersion } from "maplibre-gl";

/** Carga MapLibre en el navegador con el worker servido desde public/vendor (ver scripts/). */
export async function loadMapLibre() {
  const maplibre = await import("maplibre-gl");
  maplibre.setWorkerUrl(`/vendor/maplibre-gl-worker.mjs?v=${getVersion()}`);
  return maplibre;
}
