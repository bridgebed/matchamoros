"use client";

import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import type { LatLng } from "@/shared/lib/geo";
import { loadMapLibre } from "@/shared/lib/map-client";
import { MAP_STYLE_URL } from "@/shared/lib/map";
import { applyCozyMapTheme, showStreetDetail } from "@/shared/lib/map-theme";
import type { SuggestedAddress } from "@/shared/lib/nominatim";
import { PinIcon } from "@/shared/ui/icons";
import { CenterPin } from "./map-pin";
import { PinEditor, type PastedAddress } from "./pin-editor";

/**
 * Ubicación de la cafetería en un formulario: enseña dónde está el pin y lo acomoda en un mapa
 * a pantalla completa. Envía lat/lng en inputs ocultos y avisa al elegir otro punto, con la dirección
 * si se pegó una de Google Maps.
 */
export function LocationField({
  initial,
  onChange,
}: {
  initial: LatLng | null;
  onChange?: (point: LatLng, address: SuggestedAddress | null) => void;
}) {
  const [point, setPoint] = useState(initial);
  const [pasted, setPasted] = useState<PastedAddress | null>(null);
  const [editing, setEditing] = useState(false);

  return (
    <div>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="relative block h-44 w-full overflow-hidden rounded-[1.75rem] bg-leaf text-left shadow-soft focus-visible:outline-3 focus-visible:outline-forest"
      >
        {point ? (
          <>
            <PreviewMap point={point} />
            <CenterPin />
          </>
        ) : (
          <span className="flex h-full flex-col items-center justify-center gap-1 px-6 pb-12 text-center">
            <PinIcon size={28} className="text-forest" />
            <span className="font-extrabold">Falta el pin</span>
            <span className="text-sm">Búscala, usa tu ubicación o pega la dirección o el enlace de Google Maps</span>
          </span>
        )}
        <span className="absolute inset-x-3 bottom-3 flex min-h-11 items-center justify-center rounded-2xl bg-forest px-4 font-extrabold text-paper shadow-soft">
          {point ? "Acomodar el pin" : "Poner el pin"}
        </span>
      </button>
      <input type="hidden" name="lat" value={point?.lat ?? ""} />
      <input type="hidden" name="lng" value={point?.lng ?? ""} />
      {editing ? (
        <PinEditor
          initial={point}
          initialPasted={pasted}
          onClose={() => setEditing(false)}
          onConfirm={(next, address) => {
            setPoint(next);
            setPasted(address);
            setEditing(false);
            onChange?.(next, address?.address ?? null);
          }}
        />
      ) : null}
    </div>
  );
}

/** Mapa quieto: los toques pasan al botón que lo contiene. */
function PreviewMap({ point }: { point: LatLng }) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const centerRef = useRef(point);

  useEffect(() => {
    centerRef.current = point;
    mapRef.current?.jumpTo({ center: [point.lng, point.lat] });
  }, [point]);

  useEffect(() => {
    let cancelled = false;
    loadMapLibre().then((maplibre) => {
      if (cancelled || !containerRef.current) return;
      const map = new maplibre.Map({
        container: containerRef.current,
        style: MAP_STYLE_URL,
        center: [centerRef.current.lng, centerRef.current.lat],
        zoom: 17,
        interactive: false,
        attributionControl: false,
      });
      applyCozyMapTheme(map);
      showStreetDetail(map);
      mapRef.current = map;
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      <span ref={containerRef} className="block h-full w-full" />
      <span className="absolute right-2 top-2 rounded-full bg-card/85 px-2 text-[0.625rem]">© OpenStreetMap · OpenFreeMap</span>
    </span>
  );
}
