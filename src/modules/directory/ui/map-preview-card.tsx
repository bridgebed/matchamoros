"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { LocalMoment } from "@/modules/cafes/domain";
import { BeanIcon } from "@/shared/ui/icons";
import { directionsLinks, formatDistance } from "../domain/geo";
import type { DirectoryResult } from "../domain/query";
import { OPEN_STATE_LABELS, PRICE_LEVEL_LABELS, openState } from "../domain/status";
import { rememberDirectoryPlace } from "./return-place";

/**
 * Tarjeta que aparece sobre el mapa al tocar un pin (como en Google Maps):
 * muestras la cafetería sin que la página se mueva y el mapa sigue usable.
 */
export function MapPreviewCard({
  result: { cafe, distanceKm },
  now,
  onClose,
}: {
  result: DirectoryResult;
  now: LocalMoment;
  onClose: () => void;
}) {
  const state = openState(cafe, now);
  const photo = cafe.photos[0];

  // Escape también la cierra.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <section
      aria-label={`Cafetería seleccionada: ${cafe.name}`}
      aria-live="polite"
      className="absolute inset-x-2 bottom-2 flex gap-3 rounded-3xl bg-card p-2.5 shadow-soft ring-1 ring-forest/10"
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo.url} alt="" className="size-20 shrink-0 rounded-2xl object-cover" />
      ) : (
        <span aria-hidden className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-leaf">
          <BeanIcon size={20} />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start gap-1">
          <h3 className="min-w-0 flex-1 truncate pt-0.5 font-serif text-lg font-semibold leading-tight">{cafe.name}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="-mr-1 -mt-1 flex size-9 shrink-0 items-center justify-center rounded-full text-xl leading-none text-forest"
          >
            ×
          </button>
        </div>
        <p className="flex items-center gap-2 truncate text-sm text-forest">
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${state === "open" ? "bg-leaf text-ink" : "bg-cream text-forest"}`}
          >
            {OPEN_STATE_LABELS[state]}
          </span>
          {[formatDistance(distanceKm), cafe.priceLevel ? PRICE_LEVEL_LABELS[cafe.priceLevel] : null].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-auto flex gap-2">
          <Link
            href={`/c/${cafe.slug}`}
            onClick={() => rememberDirectoryPlace(cafe.slug)}
            className="flex min-h-10 flex-1 items-center justify-center rounded-2xl bg-forest px-3 text-sm font-semibold text-paper"
          >
            Ver ficha
          </Link>
          <a
            href={directionsLinks(cafe).google}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-10 flex-1 items-center justify-center rounded-2xl border border-forest px-3 text-sm font-semibold text-forest"
          >
            Cómo llegar
          </a>
        </div>
      </div>
    </section>
  );
}
