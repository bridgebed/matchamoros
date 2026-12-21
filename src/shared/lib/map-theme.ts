import type { Map as MapLibreMap } from "maplibre-gl";

/** Colores del mapa, de la paleta del logo. */
const MAP_COLORS = {
  land: "#f5ede1",
  water: "#b0c5c8",
  green: "#cfdcc8",
  building: "#e6dccb",
} as const;

/** Qué color le toca a una capa de relleno del estilo de OpenFreeMap, según su id. */
export function mapFillColor(layerId: string): string | null {
  if (/water|ocean|river|lake/.test(layerId)) return MAP_COLORS.water;
  if (/park|wood|forest|grass|green|garden|cemetery|pitch/.test(layerId)) return MAP_COLORS.green;
  if (/building/.test(layerId)) return MAP_COLORS.building;
  if (/landuse|landcover|residential/.test(layerId)) return MAP_COLORS.land;
  return null;
}

/**
 * Pinta el mapa con tonos crema, cielo y verde suave.
 * Si OpenFreeMap cambia sus capas, las que no reconozca se quedan como vienen.
 */
export function applyCozyMapTheme(map: MapLibreMap) {
  map.on("style.load", () => {
    for (const layer of map.getStyle().layers ?? []) {
      try {
        if (layer.type === "background") map.setPaintProperty(layer.id, "background-color", MAP_COLORS.land);
        else if (layer.type === "fill") {
          const color = mapFillColor(layer.id);
          if (color) map.setPaintProperty(layer.id, "fill-color", color);
        }
      } catch {
        // Una capa rara no debe tumbar el mapa.
      }
    }
  });
}
