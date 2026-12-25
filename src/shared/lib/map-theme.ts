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

/**
 * Para acomodar un pin: contorno de cada construcción y número exterior, donde OpenStreetMap los tenga.
 * Quita los edificios en 3D porque el techo se dibuja corrido respecto a la planta.
 */
export function showStreetDetail(map: MapLibreMap) {
  map.on("style.load", () => {
    try {
      if (map.getLayer("building-3d")) map.setLayoutProperty("building-3d", "visibility", "none");
      if (map.getLayer("building")) {
        map.setLayerZoomRange("building", 13, 24);
        map.setPaintProperty("building", "fill-color", "#dccbb0");
        map.setPaintProperty("building", "fill-outline-color", "#9a7f5c");
      }
      if (map.getSource("openmaptiles")) {
        map.addLayer({
          id: "house-numbers",
          type: "symbol",
          source: "openmaptiles",
          "source-layer": "housenumber",
          minzoom: 17,
          layout: { "text-field": ["get", "housenumber"], "text-font": ["Noto Sans Regular"], "text-size": 12 },
          paint: { "text-color": "#3a2219", "text-halo-color": "#fffdf7", "text-halo-width": 1.2 },
        });
      }
    } catch {
      // Sin este detalle el mapa sigue sirviendo.
    }
  });
}
