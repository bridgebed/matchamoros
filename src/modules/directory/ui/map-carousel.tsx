import Link from "next/link";
import { useEffect, useRef } from "react";
import type { LocalMoment } from "@/modules/cafes/domain";
import { priceLevelLabel } from "@/shared/lib/money";
import { formatDistance } from "../domain/geo";
import type { DirectoryResult } from "../domain/query";
import { OPEN_STATE_LABELS, openState } from "../domain/status";
import type { LatLng } from "../domain/types";
import { NoPhoto } from "./no-photo";
import { rememberDirectoryPlace } from "./return-place";

/**
 * Carrusel de tarjetas sobre el mapa del celular. Tocar un pin lo desliza a su tarjeta;
 * deslizar el carrusel elige la cafetería que queda al centro.
 */
export function MapCarousel({
  results,
  origin,
  now,
  selectedId,
  onSelect,
}: {
  results: DirectoryResult[];
  origin: LatLng;
  now: LocalMoment;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const scrollerRef = useRef<HTMLUListElement>(null);
  const settleRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Solo elige lo que deslizas tú: al reordenarse las tarjetas el navegador también desliza la lista,
  // y eso se llevaba el mapa lejos de tu ubicación.
  const swipedRef = useRef(false);
  const markSwipe = () => {
    swipedRef.current = true;
  };

  // Al cambiar tu ubicación las tarjetas se reordenan: vuelve a la más cercana. Va antes del efecto que
  // lleva a la elegida, para no ganarle al abrir el mapa desde una tarjeta de la lista.
  useEffect(() => {
    swipedRef.current = false;
    scrollerRef.current?.scrollTo({ left: 0 });
  }, [origin]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const card = selectedId ? scroller?.querySelector<HTMLElement>(`[data-id="${selectedId}"]`) : null;
    if (!scroller || !card) return;
    swipedRef.current = false;
    const left = card.offsetLeft - (scroller.clientWidth - card.clientWidth) / 2;
    if (Math.abs(scroller.scrollLeft - left) > 4) scroller.scrollTo({ left, behavior: "smooth" });
  }, [selectedId]);

  useEffect(() => () => {
    if (settleRef.current) clearTimeout(settleRef.current);
  }, []);

  function onScroll() {
    if (!swipedRef.current) return;
    if (settleRef.current) clearTimeout(settleRef.current);
    settleRef.current = setTimeout(() => {
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const center = scroller.scrollLeft + scroller.clientWidth / 2;
      let best: { id: string; d: number } | null = null;
      for (const el of scroller.querySelectorAll<HTMLElement>("[data-id]")) {
        const d = Math.abs(el.offsetLeft + el.clientWidth / 2 - center);
        if (!best || d < best.d) best = { id: el.dataset.id ?? "", d };
      }
      if (best && best.id !== selectedId) onSelect(best.id);
    }, 140);
  }

  if (results.length === 0) {
    return (
      <p className="absolute inset-x-4 bottom-28 rounded-3xl bg-card p-4 text-center shadow-soft">
        Nada por aquí con esos filtros.
      </p>
    );
  }

  return (
    <ul
      ref={scrollerRef}
      onScroll={onScroll}
      onPointerDown={markSwipe}
      onWheel={markSwipe}
      onKeyDown={markSwipe}
      aria-label="Cafeterías en el mapa"
      className="absolute inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] flex snap-x snap-mandatory gap-3 overflow-x-auto px-[10%] pb-3 pt-2 [scrollbar-width:none]"
    >
      {results.map(({ cafe, distanceKm }) => {
        const state = openState(cafe, now);
        const photo = cafe.photos[0];
        const isSelected = cafe.id === selectedId;
        return (
          <li key={cafe.id} data-id={cafe.id} className="w-[84%] shrink-0 snap-center">
            <Link
              href={`/c/${cafe.slug}`}
              onClick={() => rememberDirectoryPlace(cafe.slug)}
              className={`flex h-28 items-center gap-3 rounded-3xl bg-card p-2.5 shadow-[0_10px_24px_rgb(47_69_53/0.18)] ${
                isSelected ? "ring-3 ring-forest" : ""
              }`}
            >
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo.url} alt="" className="h-full w-18 shrink-0 rounded-2xl object-cover" />
              ) : (
                <NoPhoto cafe={cafe} className="h-full w-18" />
              )}
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate font-serif text-lg font-semibold leading-tight">{cafe.name}</span>
                <span className="truncate text-sm text-forest">
                  {[cafe.neighborhood, priceLevelLabel(cafe.priceLevel)].filter(Boolean).join(" · ")}
                </span>
                <span className="flex items-center justify-between gap-2">
                  <span
                    className={`truncate rounded-full px-2.5 py-0.5 text-xs font-extrabold ${state === "open" ? "bg-leaf text-ink" : "bg-cream text-forest"}`}
                  >
                    {OPEN_STATE_LABELS[state]}
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-sm font-extrabold text-forest">{formatDistance(distanceKm)}</span>
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
