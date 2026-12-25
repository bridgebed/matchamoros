"use client";

import { useState } from "react";
import { distanceKm, formatDistance, type LatLng } from "@/shared/lib/geo";
import { getMyLocation, LOCATION_ERRORS } from "@/shared/lib/my-location";
import { normalizeText } from "@/shared/lib/text";
import { Button, TextInput } from "@/shared/ui/form";
import { CheckIcon, CrosshairIcon } from "@/shared/ui/icons";

export interface CafeOption {
  id: string;
  name: string;
  neighborhood: string | null;
  lat: number | null;
  lng: number | null;
}

const SHOWN = 6;

/** Elegir la cafetería: tus recientes primero, buscador y las que tienes cerca. */
export function CafePicker({
  cafes,
  recentIds,
  value,
  onPick,
}: {
  cafes: CafeOption[];
  recentIds: string[];
  value: string;
  onPick: (cafeId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [origin, setOrigin] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [visible, setVisible] = useState(SHOWN);

  const kmTo = (c: CafeOption) => (origin && c.lat && c.lng ? distanceKm(origin, { lat: c.lat, lng: c.lng }) : null);
  const recency = (c: CafeOption) => {
    const i = recentIds.indexOf(c.id);
    return i < 0 ? recentIds.length : i;
  };
  const wanted = normalizeText(query);
  const found = cafes
    .filter((c) => normalizeText(`${c.name} ${c.neighborhood ?? ""}`).includes(wanted))
    .map((cafe) => ({ cafe, km: kmTo(cafe) }))
    .sort((a, b) =>
      origin ? (a.km ?? Infinity) - (b.km ?? Infinity) || 0 : recency(a.cafe) - recency(b.cafe) || a.cafe.name.localeCompare(b.cafe.name, "es"),
    );

  async function locate() {
    setLocating(true);
    const result = await getMyLocation();
    setLocating(false);
    setLocationError(result.ok ? null : `${LOCATION_ERRORS[result.reason]} También puedes buscarla por nombre.`);
    if (result.ok) {
      setOrigin(result.point);
      setQuery("");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <TextInput
        type="search"
        aria-label="Buscar cafetería"
        placeholder="Buscar por nombre o colonia"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        // Enter busca, no envía la visita.
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
      />
      <button
        type="button"
        disabled={locating}
        onClick={() => void locate()}
        className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-forest font-bold text-forest disabled:opacity-60"
      >
        <CrosshairIcon size={20} />
        {locating ? "Buscando dónde estás..." : "Ver las que tengo cerca"}
      </button>
      {locationError ? (
        <p role="status" className="text-sm">
          {locationError}
        </p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {found.slice(0, visible).map(({ cafe, km }) => {
          const on = cafe.id === value;
          return (
            <li key={cafe.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onPick(cafe.id)}
                className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left shadow-soft transition-transform active:scale-[0.99] ${on ? "bg-forest text-paper" : "bg-card"}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold leading-tight">{cafe.name}</span>
                  <span className="text-sm">
                    {[cafe.neighborhood, !origin && recentIds.includes(cafe.id) ? "Ya la conoces" : null].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {km !== null ? <span className="shrink-0 text-sm font-bold">{formatDistance(km)}</span> : null}
                {on ? <CheckIcon size={20} className="shrink-0" /> : null}
              </button>
            </li>
          );
        })}
      </ul>
      {found.length === 0 ? <p className="text-forest">No encontré ninguna con ese nombre.</p> : null}
      {found.length > visible ? (
        <Button variant="secondary" onClick={() => setVisible(visible + 20)}>
          Ver más cafeterías
        </Button>
      ) : null}
    </div>
  );
}
