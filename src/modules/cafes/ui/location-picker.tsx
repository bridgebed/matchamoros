"use client";

import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_CENTER } from "@/shared/lib/config";
import { loadMapLibre } from "@/shared/lib/map-client";
import { MAP_STYLE_URL } from "@/shared/lib/map";
import { applyCozyMapTheme } from "@/shared/lib/map-theme";
import { Button } from "@/shared/ui/form";

interface LatLng {
  lat: number;
  lng: number;
}

const round = (n: number) => Math.round(n * 1e6) / 1e6;

/**
 * Mapa para ubicar la cafetería: toca el mapa o arrastra el pin.
 * Escribe lat/lng en inputs ocultos para que el formulario los envíe.
 */
export function LocationPicker({ initial, error }: { initial: LatLng | null; error?: string[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const [point, setPoint] = useState<LatLng | null>(initial);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const start = initial ?? DEFAULT_CENTER;

    loadMapLibre().then((maplibre) => {
      if (cancelled || !containerRef.current) return;
      const map = new maplibre.Map({
        container: containerRef.current,
        style: MAP_STYLE_URL,
        center: [start.lng, start.lat],
        zoom: initial ? 16 : 13,
      });
      applyCozyMapTheme(map);
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");

      const marker = new maplibre.Marker({ color: "#44604a", draggable: true });
      marker.on("dragend", () => {
        const { lat, lng } = marker.getLngLat();
        setPoint({ lat: round(lat), lng: round(lng) });
      });
      if (initial) marker.setLngLat([initial.lng, initial.lat]).addTo(map);

      map.on("click", (e) => {
        marker.setLngLat(e.lngLat).addTo(map);
        setPoint({ lat: round(e.lngLat.lat), lng: round(e.lngLat.lng) });
      });

      mapRef.current = map;
      markerRef.current = marker;
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // Solo al montar: el mapa se maneja de forma imperativa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function useMyLocation() {
    if (!navigator.geolocation) {
      setGeoError("Este navegador no comparte ubicación.");
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        const next = { lat: round(coords.latitude), lng: round(coords.longitude) };
        setPoint(next);
        const map = mapRef.current;
        if (map && markerRef.current) {
          markerRef.current.setLngLat([next.lng, next.lat]).addTo(map);
          map.flyTo({ center: [next.lng, next.lat], zoom: 17 });
        }
      },
      () => {
        setLocating(false);
        setGeoError("No se pudo obtener tu ubicación. Toca el mapa para poner el pin.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={containerRef}
        className="h-64 w-full overflow-hidden rounded-2xl border border-latte"
        aria-label="Mapa para ubicar la cafetería"
      />
      <input type="hidden" name="lat" value={point?.lat ?? ""} />
      <input type="hidden" name="lng" value={point?.lng ?? ""} />
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-forest">
          {point ? `${point.lat}, ${point.lng}` : "Toca el mapa para poner el pin."}
        </p>
        <Button variant="secondary" onClick={useMyLocation} disabled={locating}>
          {locating ? "Buscando..." : "Estoy aquí"}
        </Button>
      </div>
      {geoError ? <p className="text-sm text-red-700">{geoError}</p> : null}
      {error?.map((e) => (
        <p key={e} className="text-sm text-red-700">
          {e}
        </p>
      ))}
    </div>
  );
}
