"use client";

import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { loadMapLibre } from "@/shared/lib/map-client";
import { MAP_STYLE_URL } from "@/shared/lib/map";
import { applyCozyMapTheme } from "@/shared/lib/map-theme";
import type { DirectoryResult } from "../domain/query";
import type { LatLng } from "../domain/types";

type MapLib = Awaited<ReturnType<typeof loadMapLibre>>;

const SVG_NS = "http://www.w3.org/2000/svg";

/** Pin en forma de grano de café, con borde crema para que resalte sobre el mapa. */
function pinElement(selected: boolean, label: string) {
  const el = document.createElement("button");
  el.type = "button";
  el.setAttribute("aria-label", label);
  el.className = `flex items-center justify-center drop-shadow-md ${selected ? "h-14 w-11" : "h-11 w-9"}`;
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 34 44");
  svg.setAttribute("aria-hidden", "true");
  // MapLibre coloca el botón con `transform`: una escala ahí lo sacaría de su lugar, por eso va en el dibujo.
  svg.setAttribute("class", `h-full w-full ${selected ? "scale-110 motion-safe:animate-pop" : ""}`);
  const bean = document.createElementNS(SVG_NS, "ellipse");
  for (const [k, v] of Object.entries({ cx: "17", cy: "22", rx: "14", ry: "19", "stroke-width": "3" })) bean.setAttribute(k, v);
  bean.setAttribute("class", `stroke-card ${selected ? "fill-forest" : "fill-bean"}`);
  const crease = document.createElementNS(SVG_NS, "path");
  for (const [k, v] of Object.entries({ d: "M17 6c-6 10 6 22 0 32", fill: "none", "stroke-width": "2.5", "stroke-linecap": "round" }))
    crease.setAttribute(k, v);
  crease.setAttribute("class", "stroke-paper");
  svg.append(bean, crease);
  el.append(svg);
  return el;
}

function originElement() {
  const el = document.createElement("div");
  el.setAttribute("aria-label", "Tu ubicación");
  el.className = "h-4.5 w-4.5 rounded-full border-4 border-card bg-forest shadow-[0_0_0_8px_rgb(68_96_74/0.22)]";
  return el;
}

/**
 * Mapa del directorio: un pin por resultado y un punto en tu ubicación, si se conoce.
 * Tocar un pin lo selecciona; tocar el mapa quita la selección, y en modo "elegir"
 * fija tu ubicación. `children` se dibuja encima del mapa (la tarjeta de la selección).
 */
export function DirectoryMap({
  results,
  origin,
  originKnown,
  selectedId,
  picking,
  onSelect,
  onDeselect,
  onPickOrigin,
  focusOffsetY = -60,
  className = "",
  children,
}: {
  results: DirectoryResult[];
  origin: LatLng;
  /** `false` mientras `origin` es solo el centro de la ciudad: ahí no se dibuja tu punto. */
  originKnown: boolean;
  selectedId: string | null;
  picking: boolean;
  onSelect: (id: string) => void;
  onDeselect: () => void;
  onPickOrigin: (point: LatLng) => void;
  /** Cuánto subir la cafetería elegida sobre el centro, para que la tarjeta no la tape. */
  focusOffsetY?: number;
  className?: string;
  children?: ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const libRef = useRef<MapLib | null>(null);
  const pinsRef = useRef<Marker[]>([]);
  const originRef = useRef<Marker | null>(null);
  const [ready, setReady] = useState(false);
  const handlers = useRef({ onSelect, onDeselect, onPickOrigin, picking });
  useEffect(() => {
    handlers.current = { onSelect, onDeselect, onPickOrigin, picking };
  }, [onSelect, onDeselect, onPickOrigin, picking]);

  // Crear el mapa la primera vez que se ve: en el celular la lista abre sin descargarlo.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    const create = (lib: MapLib) => {
      if (cancelled) return;
      const map = new lib.Map({
        container,
        style: MAP_STYLE_URL,
        center: [origin.lng, origin.lat],
        zoom: 12.5,
        attributionControl: false,
      });
      applyCozyMapTheme(map);
      // En el celular se acerca con los dedos y la búsqueda flota arriba: sin botones + y −,
      // y los créditos van abajo, por encima del carrusel (ver globals.css).
      const wide = window.matchMedia("(min-width: 1024px)").matches;
      map.addControl(new lib.AttributionControl({ compact: true }), wide ? "top-left" : "bottom-left");
      if (wide) map.addControl(new lib.NavigationControl({ showCompass: false }), "bottom-right");
      map.on("click", (e) => {
        if (handlers.current.picking) handlers.current.onPickOrigin({ lat: e.lngLat.lat, lng: e.lngLat.lng });
        // MapLibre también avisa "click" del mapa al tocar un pin: ese toque no deselecciona.
        else if (!(e.originalEvent.target instanceof Element && e.originalEvent.target.closest(".maplibregl-marker")))
          handlers.current.onDeselect();
      });
      libRef.current = lib;
      mapRef.current = map;
      // Se oculta y se muestra al cambiar de vista en el celular: se ajusta al volver.
      resizeObserver = new ResizeObserver(() => map.resize());
      resizeObserver.observe(container);
      setReady(true);
    };
    const visible = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      visible.disconnect();
      loadMapLibre().then(create);
    });
    visible.observe(container);
    return () => {
      cancelled = true;
      visible.disconnect();
      resizeObserver?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      originRef.current = null;
      setReady(false);
    };
    // Solo al montar: el mapa se maneja de forma imperativa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pines de resultados.
  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!ready || !map || !lib) return;
    pinsRef.current.forEach((m) => m.remove());
    pinsRef.current = results.map(({ cafe }) => {
      const el = pinElement(cafe.id === selectedId, cafe.name);
      el.addEventListener("click", (event) => {
        event.stopPropagation();
        handlers.current.onSelect(cafe.id);
      });
      return new lib.Marker({ element: el }).setLngLat([cafe.lng, cafe.lat]).addTo(map);
    });
  }, [ready, results, selectedId]);

  // Tu ubicación.
  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!ready || !map || !lib || !originKnown) return;
    originRef.current ??= new lib.Marker({ element: originElement() }).setLngLat([origin.lng, origin.lat]).addTo(map);
    originRef.current.setLngLat([origin.lng, origin.lat]);
    map.easeTo({ center: [origin.lng, origin.lat], zoom: Math.max(map.getZoom(), 14), duration: 600 });
  }, [ready, origin, originKnown]);

  // Centrar la cafetería elegida, un poco arriba del centro para que la tarjeta no la tape.
  const selected = results.find((r) => r.cafe.id === selectedId)?.cafe;
  const selectedLat = selected?.lat;
  const selectedLng = selected?.lng;
  useEffect(() => {
    if (!ready || selectedLat === undefined || selectedLng === undefined || !mapRef.current) return;
    mapRef.current.easeTo({ center: [selectedLng, selectedLat], zoom: Math.max(mapRef.current.getZoom(), 15), offset: [0, focusOffsetY] });
  }, [ready, selectedId, selectedLat, selectedLng, focusOffsetY]);

  return (
    <div className={`relative h-full w-full overflow-hidden ${className}`}>
      <div ref={containerRef} className={`h-full w-full ${picking ? "cursor-crosshair" : ""}`} />
      {picking ? (
        <p className="absolute inset-x-3 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-10 rounded-2xl lg:bottom-3 bg-ink/90 p-3 text-center text-sm font-semibold text-paper">
          Toca el mapa donde estás
        </p>
      ) : null}
      {children}
    </div>
  );
}
