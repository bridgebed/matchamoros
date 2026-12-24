"use client";

import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_CENTER } from "@/shared/lib/config";
import type { LatLng } from "@/shared/lib/geo";
import { loadMapLibre } from "@/shared/lib/map-client";
import { MAP_STYLE_URL } from "@/shared/lib/map";
import { applyCozyMapTheme } from "@/shared/lib/map-theme";
import { getMyLocation, LOCATION_ERRORS } from "@/shared/lib/my-location";
import { CrosshairIcon } from "@/shared/ui/icons";

/** Con más error que esto, el pin puede caer en otra cuadra. */
const ROUGH_ACCURACY_M = 60;

const round = (n: number) => Math.round(n * 1e6) / 1e6;

/**
 * Mapa para ubicar la cafetería: el pin se queda fijo al centro y tú mueves el mapa
 * (más fácil con el dedo que atinarle a un pin). Escribe lat/lng en inputs ocultos
 * para que el formulario los envíe, y avisa cada vez que el pin se asienta.
 */
export function LocationPicker({
  initial,
  onChange,
  className = "h-72",
}: {
  initial: LatLng | null;
  onChange?: (point: LatLng) => void;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const onChangeRef = useRef(onChange);
  const [point, setPoint] = useState<LatLng | null>(initial);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let cancelled = false;
    const start = initial ?? DEFAULT_CENTER;

    loadMapLibre().then((maplibre) => {
      if (cancelled || !containerRef.current) return;
      const map = new maplibre.Map({
        container: containerRef.current,
        style: MAP_STYLE_URL,
        center: [start.lng, start.lat],
        zoom: initial ? 17 : 13,
        attributionControl: { compact: true },
      });
      applyCozyMapTheme(map);
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      // Solo cuenta lo que mueve la persona (no el acomodo inicial del mapa).
      map.on("moveend", (e) => {
        if (!("originalEvent" in e) && !("byUser" in e)) return;
        const c = map.getCenter();
        const next = { lat: round(c.lat), lng: round(c.lng) };
        setPoint(next);
        onChangeRef.current?.(next);
      });
      mapRef.current = map;
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // Solo al montar: el mapa se maneja de forma imperativa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function goToMyLocation() {
    setLocating(true);
    setNotice(null);
    const result = await getMyLocation();
    setLocating(false);
    if (!result.ok) {
      setNotice(`${LOCATION_ERRORS[result.reason]} También puedes mover el mapa hasta la cafetería.`);
      return;
    }
    if (result.accuracyM > ROUGH_ACCURACY_M) setNotice("Tu ubicación es aproximada: mueve el mapa para afinar el pin.");
    // `byUser` marca el movimiento como elegido por la persona.
    mapRef.current?.flyTo({ center: [result.point.lng, result.point.lat], zoom: 17 }, { byUser: true });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className={`relative w-full overflow-hidden rounded-[1.75rem] bg-leaf shadow-soft ${className}`}>
        {/* Con `absolute inset-0` el mapa queda de alto 0: el CSS de MapLibre le pone position: relative. */}
        <div ref={containerRef} className="h-full w-full" aria-label="Mapa: muévelo para poner el pin en la cafetería" />
        {/* El pin vive encima del mapa, con la punta justo en el centro. */}
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
          <div className="flex size-11 -rotate-45 items-center justify-center rounded-[50%_50%_50%_0] bg-forest shadow-[0_4px_10px_rgb(47_69_53/0.35)]">
            <span className="block h-5 w-3.5 rotate-45 rounded-[50%] bg-bean" />
          </div>
        </div>
        <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-3.5 -translate-x-1/2 translate-y-0.5 rounded-[50%] bg-ink/25" />
        {point ? null : (
          <p className="pointer-events-none absolute inset-x-14 top-3 rounded-full bg-card px-3 py-2 text-center text-sm font-bold text-ink shadow-soft">
            Mueve el mapa: el pin se queda al centro
          </p>
        )}
        <button
          type="button"
          onClick={goToMyLocation}
          disabled={locating}
          className="absolute bottom-3 right-3 flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-extrabold text-paper shadow-soft disabled:opacity-70"
        >
          <CrosshairIcon size={18} />
          {locating ? "Buscando..." : "Estoy aquí"}
        </button>
      </div>
      <input type="hidden" name="lat" value={point?.lat ?? ""} />
      <input type="hidden" name="lng" value={point?.lng ?? ""} />
      {notice ? (
        <p role="status" className="text-sm font-bold text-clay-ink">
          {notice}
        </p>
      ) : null}
    </div>
  );
}
