"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toLocalMoment, type LocalMoment } from "@/modules/cafes/domain";
import { HAPPENING_KIND_ICONS, describeWhen, scheduleHappenings } from "@/modules/happenings/domain";
import { APP_TIME_ZONE, DEFAULT_CENTER } from "@/shared/lib/config";
import { Button } from "@/shared/ui/form";
import { BeanIcon, DiceIcon, PinIcon, SearchIcon } from "@/shared/ui/icons";
import { buildFilters, type FilterSpec } from "../domain/filters";
import { formatDistance } from "../domain/geo";
import { LUCKY_RADIUS_KM, pickLucky } from "../domain/lucky";
import { runDirectoryQuery, type DirectoryResult } from "../domain/query";
import { OPEN_STATE_LABELS, PRICE_LEVEL_LABELS, openState } from "../domain/status";
import type { DirectoryData, LatLng } from "../domain/types";
import { DirectoryMap } from "./directory-map";

type OriginSource = "default" | "gps" | "manual";
const DISTANCES = [1, 3, 5, 10] as const;

const GROUP_LABELS: Record<FilterSpec["group"], string> = {
  estado: "",
  precio: "Precio",
  bebida: "Bebidas",
  amenidad: "Amenidades",
};

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-10 shrink-0 rounded-full border px-3 text-sm font-semibold ${
        active ? "border-forest bg-forest text-paper" : "border-transparent bg-card text-ink shadow-soft"
      }`}
    >
      {children}
    </button>
  );
}

/** Directorio público: búsqueda, filtros, mapa y lista sincronizados, y "Voy a tener suerte". */
export function Directory({ data, initialNow }: { data: DirectoryData; initialNow: LocalMoment }) {
  const router = useRouter();
  const filters = useMemo(() => buildFilters(data.categories, data.attributes), [data]);
  const [text, setText] = useState("");
  const [active, setActive] = useState<Set<string>>(new Set());
  const [maxKm, setMaxKm] = useState<number | null>(null);
  const [origin, setOrigin] = useState<LatLng>(DEFAULT_CENTER);
  const [source, setSource] = useState<OriginSource>("default");
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [now, setNow] = useState(initialNow);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [luckMessage, setLuckMessage] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(false);
  const listRefs = useRef(new Map<string, HTMLLIElement>());

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoMessage("Tu navegador no comparte ubicación. Elige tu punto en el mapa.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        setGeoMessage(null);
        setOrigin({ lat: coords.latitude, lng: coords.longitude });
        setSource("gps");
      },
      () => {
        setLocating(false);
        setGeoMessage("No pudimos usar tu ubicación. Puedes elegir tu punto en el mapa.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  // Si ya diste permiso antes, usamos tu ubicación sin preguntar.
  useEffect(() => {
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((status) => {
        if (status.state === "granted") locate();
      })
      .catch(() => undefined);
  }, [locate]);

  // "Abierto ahora" se mantiene al día mientras la página está abierta.
  useEffect(() => {
    const id = setInterval(() => setNow(toLocalMoment(new Date(), APP_TIME_ZONE)), 60_000);
    return () => clearInterval(id);
  }, []);

  const activeFilters = useMemo(() => filters.filter((f) => active.has(f.id)), [filters, active]);
  const results = useMemo(
    () => runDirectoryQuery(data.cafes, { text, filters: activeFilters, origin, maxKm, now }),
    [data.cafes, text, activeFilters, origin, maxKm, now],
  );

  // Lo que pasa esta semana en las cafeterías que cumplen la búsqueda y los filtros.
  const thisWeek = useMemo(
    () =>
      scheduleHappenings(
        results.flatMap((r) => r.cafe.happenings.map((h) => ({ ...h, cafeName: r.cafe.name, cafeSlug: r.cafe.slug }))),
        now,
        7,
      ).slice(0, 12),
    [results, now],
  );

  const toggle = (id: string) =>
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const select = useCallback((id: string) => {
    setSelectedId(id);
    listRefs.current.get(id)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  const pickOrigin = useCallback((point: LatLng) => {
    setOrigin(point);
    setSource("manual");
    setPicking(false);
    setGeoMessage(null);
  }, []);

  function feelingLucky() {
    const radius = maxKm ?? LUCKY_RADIUS_KM;
    const pick = pickLucky(results, toLocalMoment(new Date(), APP_TIME_ZONE), radius);
    if (pick.ok) {
      setLuckMessage(null);
      router.push(`/c/${pick.result.cafe.slug}?suerte=1`);
      return;
    }
    setLuckMessage(
      pick.reason === "none-near"
        ? `No hay cafeterías a menos de ${radius} km con estos filtros. Prueba quitar alguno o ampliar la distancia.`
        : `Ninguna cafetería a menos de ${radius} km está abierta ahora con estos filtros.`,
    );
  }

  const quickFilters = filters.filter((f) => f.group === "estado" || f.group === "precio" || f.id === "bebida-matcha");
  const moreFilters = filters.filter((f) => !quickFilters.includes(f));
  const moreGroups = (["bebida", "amenidad"] as const).map((g) => ({ group: g, specs: moreFilters.filter((f) => f.group === g) }));
  const activeMoreCount = moreFilters.filter((f) => active.has(f.id)).length;

  return (
    <div className="flex flex-col gap-4">
      <label className="flex min-h-13 items-center gap-2.5 rounded-full bg-card px-4 shadow-soft focus-within:ring-2 focus-within:ring-forest/30">
        <SearchIcon size={20} className="shrink-0 text-matcha" />
        <input
          type="search"
          aria-label="Buscar"
          placeholder="Café, colonia o bebida (ej. matcha)"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-forest/60 focus:outline-none"
        />
      </label>

      <Button variant="special" onClick={feelingLucky} className="flex min-h-14 items-center justify-center gap-2.5 text-lg">
        <DiceIcon />
        Voy a tener suerte
      </Button>
      {luckMessage ? (
        <p role="status" className="rounded-2xl bg-cream p-3 text-ink">
          {luckMessage}
        </p>
      ) : null}

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Filtros rápidos">
        {quickFilters.map((f) => (
          <Chip key={f.id} active={active.has(f.id)} onClick={() => toggle(f.id)}>
            {f.label}
          </Chip>
        ))}
        <Chip active={showMore || activeMoreCount > 0} onClick={() => setShowMore((v) => !v)}>
          Más filtros{activeMoreCount ? ` (${activeMoreCount})` : ""} ▾
        </Chip>
      </div>

      {showMore ? (
        <div className="flex flex-col gap-3 rounded-3xl bg-card shadow-soft p-4">
          {moreGroups.map(({ group, specs }) =>
            specs.length ? (
              <fieldset key={group}>
                <legend className="mb-2 font-semibold">{GROUP_LABELS[group]}</legend>
                <div className="flex flex-wrap gap-2">
                  {specs.map((f) => (
                    <Chip key={f.id} active={active.has(f.id)} onClick={() => toggle(f.id)}>
                      {f.label}
                    </Chip>
                  ))}
                </div>
              </fieldset>
            ) : null,
          )}
          <fieldset>
            <legend className="mb-2 font-semibold">Distancia máxima</legend>
            <div className="flex flex-wrap gap-2">
              <Chip active={maxKm === null} onClick={() => setMaxKm(null)}>
                Cualquiera
              </Chip>
              {DISTANCES.map((d) => (
                <Chip key={d} active={maxKm === d} onClick={() => setMaxKm(d)}>
                  {d} km
                </Chip>
              ))}
            </div>
          </fieldset>
          {active.size > 0 || maxKm !== null ? (
            <Button
              variant="ghost"
              onClick={() => {
                setActive(new Set());
                setMaxKm(null);
              }}
            >
              Quitar filtros
            </Button>
          ) : null}
        </div>
      ) : null}

      {thisWeek.length > 0 ? (
        <section aria-labelledby="esta-semana">
          <h2 id="esta-semana" className="mb-2 font-serif text-xl">
            Esta semana
          </h2>
          <ul className="-mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-1">
            {thisWeek.map(({ happening: h, status }) => (
              <li key={h.id} className="w-60 shrink-0 snap-start">
                <Link
                  href={`/c/${h.cafeSlug}`}
                  className="flex h-full flex-col rounded-3xl bg-card shadow-soft p-3"
                >
                  <span className="text-sm font-semibold text-forest">
                    {HAPPENING_KIND_ICONS[h.kind]} {h.cafeName}
                  </span>
                  <span className="font-serif text-lg leading-tight">{h.title}</span>
                  <span className={`mt-auto text-sm ${status.state === "now" ? "font-semibold text-matcha" : "text-forest"}`}>
                    {describeWhen(h, status, now)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-col gap-2">
        <DirectoryMap
          results={results}
          origin={origin}
          selectedId={selectedId}
          picking={picking}
          onSelect={select}
          onPickOrigin={pickOrigin}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-forest">
          <span className="flex items-center gap-1 font-semibold">
            <PinIcon size={16} />
            {source === "gps"
              ? "Cerca de ti"
              : source === "manual"
                ? "Desde el punto que elegiste"
                : "Desde el centro de Matamoros"}
          </span>
          <span className="flex gap-1">
            {source !== "gps" ? (
              <Button variant="ghost" disabled={locating} onClick={locate}>
                {locating ? "Buscando…" : "Usar mi ubicación"}
              </Button>
            ) : null}
            <Button variant="ghost" onClick={() => setPicking((v) => !v)}>
              {picking ? "Cancelar" : "Elegir en el mapa"}
            </Button>
          </span>
        </div>
        {geoMessage ? <p className="text-sm text-forest">{geoMessage}</p> : null}
      </div>

      <p className="text-sm font-semibold text-forest" aria-live="polite">
        {results.length === 1 ? "1 cafetería" : `${results.length} cafeterías`}
      </p>
      {results.length === 0 ? (
        <p className="rounded-3xl bg-cream p-4">Nada por aquí con esos filtros. Prueba con menos.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {results.map((r) => (
            <ResultRow
              key={r.cafe.id}
              result={r}
              now={now}
              selected={r.cafe.id === selectedId}
              refCallback={(el) => {
                if (el) listRefs.current.set(r.cafe.id, el);
                else listRefs.current.delete(r.cafe.id);
              }}
              onFocusMap={() => setSelectedId(r.cafe.id)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function ResultRow({
  result: { cafe, distanceKm },
  now,
  selected,
  refCallback,
  onFocusMap,
}: {
  result: DirectoryResult;
  now: LocalMoment;
  selected: boolean;
  refCallback: (el: HTMLLIElement | null) => void;
  onFocusMap: () => void;
}) {
  const state = openState(cafe, now);
  const photo = cafe.photos[0];
  const today = scheduleHappenings(cafe.happenings, now, 0)[0];
  return (
    <li
      ref={refCallback}
      className={`flex gap-3.5 rounded-3xl bg-card p-2.5 shadow-soft ${selected ? "ring-2 ring-matcha" : ""}`}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo.url} alt="" loading="lazy" className="size-24 shrink-0 rounded-2xl object-cover" />
      ) : (
        <span aria-hidden className="flex size-24 shrink-0 items-center justify-center rounded-2xl bg-leaf">
          <BeanIcon size={22} />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Link href={`/c/${cafe.slug}`} className="pt-1 font-serif text-lg font-semibold leading-tight underline-offset-2 hover:underline">
          {cafe.name}
        </Link>
        <p className="truncate text-sm text-forest">
          {[cafe.neighborhood, cafe.priceLevel ? PRICE_LEVEL_LABELS[cafe.priceLevel] : null].filter(Boolean).join(" · ")}
        </p>
        {today ? (
          <p className="truncate text-sm font-semibold text-matcha">
            {HAPPENING_KIND_ICONS[today.happening.kind]} Hoy: {today.happening.title}
          </p>
        ) : null}
        <p className="mt-auto flex items-center justify-between gap-2 text-sm">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${state === "open" ? "bg-leaf text-ink" : "bg-cream text-forest"}`}
          >
            {OPEN_STATE_LABELS[state]}
          </span>
          <button type="button" onClick={onFocusMap} className="min-h-8 font-semibold text-forest underline">
            {formatDistance(distanceKm)}
          </button>
        </p>
      </div>
    </li>
  );
}
