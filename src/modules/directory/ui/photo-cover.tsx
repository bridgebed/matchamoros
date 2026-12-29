"use client";

import { useState } from "react";
import { Photo } from "@/shared/ui/photo";
import type { DirectoryCafe } from "../domain/types";
import { loadedPhoto } from "./photo-morph";

/** Portada: las fotos se deslizan de lado y un contador, entre los botones de las esquinas, dice en cuál vas. */
export function PhotoCover({ slug, photos, name }: { slug: string; photos: DirectoryCafe["photos"]; name: string }) {
  const [placeholder] = useState(() => loadedPhoto(slug));
  const [current, setCurrent] = useState(0);

  return (
    <>
      <div
        role="group"
        aria-label={`Fotos de ${name}`}
        // Con teclado se recorre con las flechas.
        tabIndex={photos.length > 1 ? 0 : undefined}
        onScroll={(e) => setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex size-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
      >
        {photos.map((p, i) => (
          <Photo
            key={p.url}
            src={p.url}
            alt={p.caption ?? `${name}, foto ${i + 1}`}
            sizes="(min-width: 1024px) 672px, 100vw"
            eager={i === 0}
            placeholderSrc={i === 0 ? placeholder : null}
            className="size-full shrink-0 snap-center object-cover"
          />
        ))}
      </div>
      {photos.length > 1 ? (
        <p className="pointer-events-none absolute left-1/2 top-[max(1rem,env(safe-area-inset-top))] mt-1.5 -translate-x-1/2 rounded-full bg-card px-3 py-2 text-xs font-extrabold text-ink shadow-soft">
          {current + 1} / {photos.length} fotos
        </p>
      ) : null}
    </>
  );
}
