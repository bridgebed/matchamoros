"use client";

import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { useEffect, useRef } from "react";
import { loadMapLibre } from "@/shared/lib/map-client";
import { MAP_STYLE_URL } from "@/shared/lib/map";
import type { DirectoryResult } from "../domain/query";
import type { LatLng } from "../domain/types";

type MapLib = Awaited<ReturnType<typeof loadMapLibre>>;

function pinElement(selected: boolean, label: string) {
  const el = document.createElement("button");
  el.type = "button";
  el.setAttribute("aria-label", label);
  el.textContent = "☕";
  el.className = selected
    ? "flex h-11 w-11 items-center justify-center rounded-full border-2 border-paper bg-matcha text-xl shadow-lg"
    : "flex h-9 w-9 items-center justify-center rounded-full border-2 border-paper bg-coffee text-base shadow";
  return el;
}

function originElement() {
  const el = document.createElement("div");
  el.setAttribute("aria-label", "Tu ubicación");
  el.className = "h-4 w-4 rounded-full border-2 border-white bg-sky-500 shadow-[0_0_0_6px_rgba(14,165,233,0.25)]";
  return el;
}

/**
 * Mapa del directorio: un pin por resultado y un punto azul en tu ubicación.
 * Tocar un pin lo selecciona; en modo "elegir", tocar el mapa fija tu ubicación.
 */
export function DirectoryMap({
  results,
  origin,
  selectedId,
  picking,
  onSelect,
  onPickOrigin,
}: {
  results: DirectoryResult[];
  origin: LatLng;
  selectedId: string | null;
  picking: boolean;
  onSelect: (id: string) => void;
  onPickOrigin: (point: LatLng) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const libRef = useRef<MapLib | null>(null);
  const pinsRef = useRef<Marker[]>([]);
  const originRef = useRef<Marker | null>(null);
  const handlers = useRef({ onSelect, onPickOrigin, picking });
  useEffect(() => {
    handlers.current = { onSelect, onPickOrigin, picking };
  }, [onSelect, onPickOrigin, picking]);

  // Crear el mapa una vez.
  useEffect(() => {
    let cancelled = false;
    loadMapLibre().then((lib) => {
      if (cancelled || !containerRef.current) return;
      const map = new lib.Map({
        container: containerRef.current,
        style: MAP_STYLE_URL,
        center: [origin.lng, origin.lat],
        zoom: 12.5,
      });
      map.addControl(new lib.NavigationControl({ showCompass: false }), "top-right");
      map.on("click", (e) => {
        if (handlers.current.picking) handlers.current.onPickOrigin({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      });
      libRef.current = lib;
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

  // Pines de resultados.
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const map = mapRef.current;
      const lib = libRef.current;
      if (!map || !lib) {
        frame = requestAnimationFrame(draw);
        return;
      }
      pinsRef.current.forEach((m) => m.remove());
      pinsRef.current = results.map(({ cafe }) => {
        const el = pinElement(cafe.id === selectedId, cafe.name);
        el.addEventListener("click", (event) => {
          event.stopPropagation();
          handlers.current.onSelect(cafe.id);
        });
        return new lib.Marker({ element: el }).setLngLat([cafe.lng, cafe.lat]).addTo(map);
      });
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [results, selectedId]);

  // Tu ubicación.
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const map = mapRef.current;
      const lib = libRef.current;
      if (!map || !lib) {
        frame = requestAnimationFrame(draw);
        return;
      }
      originRef.current ??= new lib.Marker({ element: originElement() }).setLngLat([origin.lng, origin.lat]).addTo(map);
      originRef.current.setLngLat([origin.lng, origin.lat]);
      map.easeTo({ center: [origin.lng, origin.lat], duration: 600 });
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [origin]);

  // Centrar la cafetería elegida desde la lista.
  useEffect(() => {
    const selected = results.find((r) => r.cafe.id === selectedId);
    if (selected && mapRef.current) mapRef.current.easeTo({ center: [selected.cafe.lng, selected.cafe.lat], zoom: 15 });
  }, [selectedId, results]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-latte">
      <div ref={containerRef} className={`h-[42vh] min-h-64 w-full ${picking ? "cursor-crosshair" : ""}`} />
      {picking ? (
        <p className="absolute inset-x-3 top-3 rounded-xl bg-espresso/90 p-2 text-center text-sm text-paper">
          Toca el mapa donde estás
        </p>
      ) : null}
    </div>
  );
}
