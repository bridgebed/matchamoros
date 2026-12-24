"use client";

import { trackCafe } from "@/modules/stats";
import { DirectionsIcon } from "@/shared/ui/icons";
import { directionsLinks, distanceKm, formatDistance } from "../domain/geo";
import type { LatLng } from "../domain/types";
import { useOrigin } from "./use-origin";

/** "Cómo llegar", con la distancia solo si ya habías compartido tu ubicación (aquí no se pide). */
export function DirectionsButton({ cafeId, to }: { cafeId: string; to: LatLng }) {
  const { origin, source } = useOrigin();
  const links = directionsLinks(to);
  const track = () => trackCafe(cafeId, "directions");
  const other = "inline-flex min-h-11 items-center font-extrabold text-forest underline";
  return (
    <div>
      <a
        href={links.google}
        onClick={track}
        target="_blank"
        rel="noreferrer"
        className="flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-forest px-4 text-lg font-extrabold text-paper"
      >
        <DirectionsIcon size={20} />
        Cómo llegar{source === "gps" ? ` · ${formatDistance(distanceKm(origin, to))}` : ""}
      </a>
      <p className="-mb-2 text-center text-sm">
        Abrir en{" "}
        <a href={links.google} onClick={track} target="_blank" rel="noreferrer" className={other}>
          Google Maps
        </a>{" "}
        o{" "}
        <a href={links.waze} onClick={track} target="_blank" rel="noreferrer" className={other}>
          Waze
        </a>
      </p>
    </div>
  );
}
