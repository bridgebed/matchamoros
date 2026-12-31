"use client";

import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { DEFAULT_CENTER } from "@/shared/lib/config";
import { circleRing, distanceKm, type LatLng } from "@/shared/lib/geo";
import { loadMapLibre } from "@/shared/lib/map-client";
import { findUrl, googleMapsUrl, isShortMapLink, mapLinkLabel, parseMapPoint } from "@/shared/lib/map-link";
import { MAP_STYLE_URL } from "@/shared/lib/map";
import { applyCozyMapTheme, showStreetDetail } from "@/shared/lib/map-theme";
import { getMyLocation, LOCATION_ERRORS, refineMyLocation } from "@/shared/lib/my-location";
import { searchPlaces, type PlaceResult, type SuggestedAddress } from "@/shared/lib/nominatim";
import { Button } from "@/shared/ui/form";
import { ChevronIcon, CloseIcon, CrosshairIcon, SearchIcon } from "@/shared/ui/icons";
import { resolveMapLink } from "../actions/map-link-action";
import { parseMapsAddress, type MapsAddress } from "../domain/maps-address";
import { locateAddress } from "./locate-address";
import { CenterPin } from "./map-pin";
import { useAddressSuggestion } from "./use-address-suggestion";

const CITY_ZOOM = 13;
/** Desde aquí se distingue cada local. */
const PRECISE_ZOOM = 18;
const MAX_ZOOM = 21;
/** Cuánto mueve cada toque de las flechas: menos de medio metro con el acercamiento al máximo. */
const NUDGE_PX = 4;
const ACCURACY_SOURCE = "mi-ubicacion";

const NO_POINT = "Ese enlace no trae el punto ni la dirección. Pega la dirección, o deja el dedo sobre el lugar en Google Maps y copia las coordenadas.";

/** Dirección pegada de Google Maps. Es más completa que la que se saca del pin, así que se prefiere. */
export interface PastedAddress {
  address: SuggestedAddress;
  /** Dónde quedó; si el pin se lleva lejos de ahí, la dirección ya no es la suya. `null` si no se ubicó la cuadra. */
  near: LatLng | null;
}
const PASTED_REACH_KM = 0.5;

const round = (n: number) => Math.round(n * 1e6) / 1e6;

const NUDGES = [
  { label: "Mover el pin al norte", by: [0, -1], place: "col-start-2 row-start-1", turn: "-rotate-90" },
  { label: "Mover el pin al oeste", by: [-1, 0], place: "col-start-1 row-start-2", turn: "rotate-180" },
  { label: "Mover el pin al este", by: [1, 0], place: "col-start-3 row-start-2", turn: "" },
  { label: "Mover el pin al sur", by: [0, 1], place: "col-start-2 row-start-3", turn: "rotate-90" },
] as const;

const overlayButton = "flex size-12 items-center justify-center rounded-full bg-card text-xl font-extrabold text-ink shadow-soft disabled:opacity-60";

/**
 * Mapa a pantalla completa para acomodar el pin. El pin se queda al centro y se mueve el mapa, así el
 * dedo no tapa el punto. Para que sea preciso: al soltar no se sigue deslizando, al pellizcar el pin no
 * se mueve de su lugar, un toque lo lleva a ese punto y las flechas lo mueven de a poquito.
 */
export function PinEditor({
  initial,
  initialPasted,
  onConfirm,
  onClose,
}: {
  initial: LatLng | null;
  initialPasted: PastedAddress | null;
  onConfirm: (point: LatLng, pasted: PastedAddress | null) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const refineRef = useRef<AbortController | null>(null);
  const [point, setPoint] = useState(initial);
  const [moving, setMoving] = useState(false);
  const [zoom, setZoom] = useState(initial ? PRECISE_ZOOM : CITY_ZOOM);
  const [busy, setBusy] = useState<"search" | "locate" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [places, setPlaces] = useState<PlaceResult[]>([]);
  const [lastPasted, setPasted] = useState(initialPasted);
  const { suggestion, loading } = useAddressSuggestion(point);

  useEffect(() => {
    dialogRef.current?.showModal();
    let cancelled = false;
    const start = initial ?? DEFAULT_CENTER;
    const stopRefining = () => refineRef.current?.abort();

    loadMapLibre().then((maplibre) => {
      if (cancelled || !containerRef.current) return;
      const map = new maplibre.Map({
        container: containerRef.current,
        style: MAP_STYLE_URL,
        center: [start.lng, start.lat],
        zoom: initial ? PRECISE_ZOOM : CITY_ZOOM,
        maxZoom: MAX_ZOOM,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        // El doble toque acerca hacia el dedo y se llevaría el pin; aquí un toque es "ponlo aquí".
        doubleClickZoom: false,
        attributionControl: { compact: true },
      });
      applyCozyMapTheme(map);
      showStreetDetail(map);
      map.touchZoomRotate.disableRotation();
      map.touchZoomRotate.enable({ around: "center" });
      map.scrollZoom.enable({ around: "center" });
      map.dragPan.enable({ maxSpeed: 0 });
      // Con dos dedos solo se acerca o aleja: si no, el pin se corre al pellizcar.
      const canvas = map.getCanvasContainer();
      canvas.addEventListener("touchstart", (e) => e.touches.length > 1 && map.dragPan.disable(), { capture: true });
      for (const end of ["touchend", "touchcancel"] as const)
        canvas.addEventListener(end, (e) => e.touches.length === 0 && map.dragPan.enable({ maxSpeed: 0 }));

      map.on("click", (e) => {
        stopRefining();
        map.easeTo({ center: e.lngLat, duration: 200 }, { byUser: true });
      });
      map.on("dragstart", () => {
        stopRefining();
        setNotice(null);
      });
      map.on("movestart", () => setMoving(true));
      map.on("zoom", () => setZoom(map.getZoom()));
      let last: LatLng = start;
      map.on("moveend", (e) => {
        setMoving(false);
        // Solo cuenta lo que mueve la persona (no el acomodo inicial del mapa).
        if (!("originalEvent" in e) && !("byUser" in e)) return;
        const c = map.getCenter();
        const next = { lat: round(c.lat), lng: round(c.lng) };
        // Acercar o alejar no cambia el punto: tampoco cuenta como haberlo puesto.
        if (distanceKm(last, next) < 0.0002) return;
        last = next;
        setPoint(next);
      });
      mapRef.current = map;
    });

    return () => {
      cancelled = true;
      stopRefining();
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // Solo al montar: el mapa se maneja de forma imperativa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function goTo(target: LatLng, zoomTo = PRECISE_ZOOM) {
    const map = mapRef.current;
    if (!map) return;
    // Sin vuelo: el punto queda puesto de inmediato y no se puede confirmar a medio camino.
    map.jumpTo({ center: [target.lng, target.lat], zoom: Math.max(map.getZoom(), zoomTo) }, { byUser: true });
    // Si ya estaba ahí, igual cuenta como elegido.
    setPoint({ lat: round(target.lat), lng: round(target.lng) });
  }

  /** Círculo con el margen de error del GPS: el local está en algún lugar adentro. */
  function drawAccuracy(center: LatLng, accuracyM: number) {
    const map = mapRef.current;
    if (!map) return;
    const data = {
      type: "Feature" as const,
      properties: {},
      geometry: { type: "Polygon" as const, coordinates: [circleRing(center, accuracyM)] },
    };
    const source = map.getSource<GeoJSONSource>(ACCURACY_SOURCE);
    if (source) {
      source.setData(data);
      return;
    }
    // Si el estilo aún no carga, el círculo no sale; la ubicación sí.
    if (!map.isStyleLoaded()) return;
    map.addSource(ACCURACY_SOURCE, { type: "geojson", data });
    map.addLayer({ id: ACCURACY_SOURCE, type: "fill", source: ACCURACY_SOURCE, paint: { "fill-color": "#44604a", "fill-opacity": 0.14 } });
  }

  async function goToMyLocation() {
    refineRef.current?.abort();
    const refine = new AbortController();
    refineRef.current = refine;
    setBusy("locate");
    setNotice(null);
    setPlaces([]);
    const result = await getMyLocation();
    if (refine.signal.aborted) return setBusy(null);
    if (!result.ok) {
      setBusy(null);
      setNotice(`${LOCATION_ERRORS[result.reason]} También puedes buscar la calle o mover el mapa.`);
      return;
    }
    const show = (at: LatLng, accuracyM: number) => {
      goTo(at);
      drawAccuracy(at, accuracyM);
      setNotice(`Tu celular tiene un margen de ${Math.max(1, Math.round(accuracyM))} m. Mueve el mapa hasta la entrada.`);
    };
    show(result.point, result.accuracyM);
    await refineMyLocation(result.accuracyM, show, refine.signal);
    if (refineRef.current === refine) setBusy(null);
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Vive en un portal: sin esto React también enviaría el formulario de la cafetería.
    event.stopPropagation();
    const text = String(new FormData(event.currentTarget).get("lugar") ?? "").trim();
    if (!text) return;
    (document.activeElement as HTMLElement | null)?.blur();
    refineRef.current?.abort();
    setPlaces([]);
    setNotice(null);

    setPasted(null);
    setBusy("search");
    try {
      const url = findUrl(text);
      if (url || parseMapPoint(text)) {
        const link = url && isShortMapLink(url) ? await resolveMapLink(text) : { ok: true as const, data: text };
        if (link.ok) await openLink(link.data);
        else setNotice(link.error);
      } else if (parseMapsAddress(text)) {
        await findAddress(parseMapsAddress(text)!);
      } else {
        const found = await searchPlaces(text);
        setPlaces(found);
        if (found.length === 0) setNotice("No la encontramos. Prueba solo con la calle y la colonia, o pega la dirección o el enlace de Google Maps.");
      }
    } catch {
      setNotice("No se pudo buscar. Revisa tu conexión o mueve el mapa a mano.");
    }
    setBusy(null);
  }

  /** Coordenadas o enlace completo: usa su punto y, si no lo trae, la dirección que venga en él. */
  async function openLink(text: string) {
    const url = findUrl(text);
    const label = url && mapLinkLabel(url);
    const address = label ? parseMapsAddress(label, { named: true }) : null;
    const exact = parseMapPoint(text);
    if (exact) foundExact(exact, address);
    else if (address) await findAddress(address);
    else setNotice(NO_POINT);
  }

  async function findAddress(address: MapsAddress) {
    // Desde antes de buscar: si falla la conexión, la dirección pegada no se pierde.
    setPasted({ address, near: null });
    const { point: found, places } = await locateAddress(address);
    setPasted({ address, near: found });
    if (found) {
      goTo(found);
      setNotice("Esta es la cuadra. Mueve el mapa hasta la entrada.");
    } else if (places.length > 0) {
      setPlaces(places);
    } else {
      setNotice("Guardamos la dirección, pero esa calle no está en el mapa. Muévelo hasta la entrada.");
    }
  }

  function foundExact(at: LatLng, address: SuggestedAddress | null) {
    goTo(at, 19);
    if (address) setPasted({ address, near: at });
    setNotice("Listo, el pin está en el punto que pegaste. Revisa que sea la entrada.");
  }

  const pasted = lastPasted?.near && point && distanceKm(lastPasted.near, point) > PASTED_REACH_KM ? null : lastPasted;
  const shown = pasted?.address ?? suggestion;
  const address = shown ? [shown.address, shown.neighborhood].filter(Boolean).join(", ") : null;
  const far = zoom < PRECISE_ZOOM - 1;

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-label="Acomoda el pin"
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }}
      onClick={(e) => e.stopPropagation()}
      className="motion-safe:open:animate-sheet-in m-0 h-dvh max-h-none w-full max-w-none bg-paper p-0 text-ink backdrop:bg-ink/45 lg:m-auto lg:h-[90dvh] lg:max-w-3xl lg:rounded-[1.75rem]"
    >
      <div className="flex h-full flex-col">
        <div className="flex flex-col gap-2 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-semibold">Acomoda el pin</h2>
            <button type="button" onClick={onClose} aria-label="Cerrar sin cambiar" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-cream">
              <CloseIcon size={18} />
            </button>
          </div>
          <form onSubmit={handleSearch} role="search" className="flex gap-2">
            <input
              name="lugar"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              aria-label="Dirección, calle o enlace de Google Maps"
              placeholder="Dirección o enlace de Google Maps"
              className="min-h-12 min-w-0 flex-1 rounded-full border border-latte bg-card px-4 text-base focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            />
            <button
              type="submit"
              aria-label="Buscar"
              disabled={busy === "search"}
              className="flex size-12 shrink-0 items-center justify-center rounded-full bg-forest text-paper disabled:opacity-60"
            >
              <SearchIcon size={20} />
            </button>
          </form>
        </div>

        <div className="relative min-h-0 flex-1 overflow-hidden bg-leaf">
          <div ref={containerRef} className="h-full w-full" aria-label="Mapa: muévelo o toca un punto para poner el pin" />
          <CenterPin lifted={moving} />

          {places.length > 0 ? (
            <ul aria-label="Lugares encontrados" className="absolute inset-x-3 top-3 z-10 max-h-[70%] overflow-y-auto rounded-3xl bg-card p-2 shadow-soft">
              {places.map((place) => (
                <li key={`${place.point.lat},${place.point.lng}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setPlaces([]);
                      goTo(place.point);
                      setNotice("Esta es la calle. Mueve el mapa hasta la entrada.");
                    }}
                    className="flex min-h-12 w-full flex-col justify-center rounded-2xl px-3 py-2 text-left active:bg-leaf"
                  >
                    <span className="font-extrabold">{place.name}</span>
                    <span className="text-sm text-forest">{place.detail}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className="pointer-events-none absolute inset-x-3 top-3 text-center">
              {notice || busy || far ? (
                <span className="inline-block rounded-2xl bg-ink/90 px-4 py-2 text-sm font-bold text-paper">
                  {notice ?? (busy === "search" ? "Buscando..." : busy === "locate" ? "Buscando dónde estás..." : "Acércate hasta ver las construcciones")}
                </span>
              ) : null}
            </p>
          )}

          <button
            type="button"
            onClick={goToMyLocation}
            disabled={busy === "locate"}
            className="absolute bottom-10 left-3 flex min-h-12 items-center gap-2 rounded-full bg-ink px-4 text-sm font-extrabold text-paper shadow-soft disabled:opacity-70"
          >
            <CrosshairIcon size={18} />
            {busy === "locate" ? "Afinando..." : "Estoy aquí"}
          </button>
          <div className="absolute bottom-10 right-3 flex flex-col items-end gap-3">
            <div className="flex gap-2">
              <button type="button" aria-label="Alejar" onClick={() => mapRef.current?.zoomOut({ duration: 200 })} className={overlayButton}>
                −
              </button>
              <button type="button" aria-label="Acercar" onClick={() => mapRef.current?.zoomIn({ duration: 200 })} className={overlayButton}>
                +
              </button>
            </div>
            <div role="group" aria-label="Mover el pin de a poquito" className="grid grid-cols-3 grid-rows-3 rounded-full bg-card/90 shadow-soft">
              {NUDGES.map(({ label, by, place, turn }) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  onClick={() => {
                    refineRef.current?.abort();
                    mapRef.current?.panBy([by[0] * NUDGE_PX, by[1] * NUDGE_PX], { duration: 0 }, { byUser: true });
                  }}
                  className={`flex size-11 items-center justify-center rounded-full text-forest active:bg-leaf ${place}`}
                >
                  <ChevronIcon size={20} className={turn} />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <p className="min-w-0 text-sm" aria-live="polite">
              {point ? (
                <>
                  <span className="block truncate font-extrabold">{address || (loading ? "Buscando la dirección..." : "Pin puesto")}</span>
                  <span className="text-forest">La punta del pin es el punto exacto</span>
                </>
              ) : (
                "Mueve el mapa, toca un punto o busca la calle"
              )}
            </p>
            {point ? (
              <a
                href={googleMapsUrl(point)}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-11 shrink-0 items-center text-sm font-extrabold text-forest underline"
              >
                Ver en Google Maps
              </a>
            ) : null}
          </div>
          <Button disabled={!point || moving} onClick={() => point && onConfirm(point, pasted)}>
            Usar este punto
          </Button>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
