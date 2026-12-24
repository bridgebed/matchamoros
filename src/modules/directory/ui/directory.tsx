"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toLocalMoment, type LocalMoment } from "@/modules/cafes/domain";
import { scheduleHappenings } from "@/modules/happenings/domain";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { NamedIcon } from "@/shared/ui/named-icon";
import { Button } from "@/shared/ui/form";
import { CrosshairIcon, DiceIcon, ListIcon, MapIcon, PinIcon, SearchIcon, SlidersIcon } from "@/shared/ui/icons";
import { buildFilters, type FilterSpec } from "../domain/filters";
import { formatDistance } from "../domain/geo";
import { LUCKY_RADIUS_KM, pickLucky } from "../domain/lucky";
import { runDirectoryQuery, type DirectoryResult } from "../domain/query";
import { OPEN_STATE_LABELS, PRICE_LEVEL_LABELS, openState } from "../domain/status";
import type { DirectoryData, LatLng } from "../domain/types";
import { DISTANCE_OPTIONS_KM, parseDirectoryParams, serializeDirectoryParams, type DirectoryView } from "../domain/url-state";
import { DirectoryMap } from "./directory-map";
import { MapPreviewCard } from "./map-preview-card";
import { NoPhoto } from "./no-photo";
import { rememberDirectoryPlace, takeScrollFor } from "./return-place";
import { ORIGIN_LABELS, useOrigin } from "./use-origin";

const GROUP_LABELS: Record<FilterSpec["group"], string> = {
  estado: "",
  precio: "Precio",
  bebida: "Bebidas",
  amenidad: "Amenidades",
};

/** Los que van siempre a la vista; el resto vive en el panel de filtros. */
const isQuickFilter = (f: FilterSpec) => f.group === "estado" || f.group === "precio" || f.id === "bebida-matcha";

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-10 shrink-0 rounded-full px-3.5 text-sm font-bold transition-colors ${
        active ? "bg-forest text-paper" : "bg-card text-ink shadow-soft"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Directorio público. En el celular abre en la lista, con búsqueda y filtros fijos arriba,
 * y un botón lleva al mapa a pantalla completa con un carrusel ligado a los pines.
 * En pantallas grandes, lista y mapa van lado a lado. El dado de "Voy a tener suerte"
 * siempre está a la mano.
 */
export function Directory({ data, initialNow }: { data: DirectoryData; initialNow: LocalMoment }) {
  const router = useRouter();
  // Al llegar (o regresar de una ficha con Atrás) la dirección trae tus filtros y la vista.
  const searchParams = useSearchParams();
  const [initialState] = useState(() => parseDirectoryParams(Object.fromEntries(searchParams)));
  const filters = useMemo(() => buildFilters(data.categories, data.attributes), [data]);
  const [text, setText] = useState(initialState.text);
  const [active, setActive] = useState<Set<string>>(() => new Set(initialState.filterIds));
  const [maxKm, setMaxKm] = useState<number | null>(initialState.maxKm);
  const [view, setView] = useState<DirectoryView>(initialState.view);
  // Si vienes con filtros del panel ya puestos, el panel abre para que los veas.
  const [showFilters, setShowFilters] = useState(
    () => initialState.maxKm !== null || filters.some((f) => !isQuickFilter(f) && initialState.filterIds.includes(f.id)),
  );
  const { origin, source, locating, message: geoMessage, locate, pick } = useOrigin();
  const [picking, setPicking] = useState(false);
  const [now, setNow] = useState(initialNow);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [luckMessage, setLuckMessage] = useState<string | null>(null);

  // La búsqueda, los filtros y la vista viven en la dirección, para volver a ellos desde una ficha.
  useEffect(() => {
    const query = serializeDirectoryParams({ text, filterIds: [...active], maxKm, view });
    if (query !== window.location.search) window.history.replaceState(null, "", window.location.pathname + query);
  }, [text, active, maxKm, view]);

  // Si regresas de una ficha, vuelves a la misma altura de la página.
  useEffect(() => {
    const y = takeScrollFor(window.location.pathname + window.location.search);
    if (y === null) return;
    const frame = requestAnimationFrame(() => window.scrollTo(0, y));
    return () => cancelAnimationFrame(frame);
  }, []);

  // "Abierto ahora" se mantiene al día mientras la página está abierta.
  useEffect(() => {
    const id = setInterval(() => setNow(toLocalMoment(new Date(), APP_TIME_ZONE)), 60_000);
    return () => clearInterval(id);
  }, []);

  // El aviso de la suerte se va solo.
  useEffect(() => {
    if (!luckMessage) return;
    const id = setTimeout(() => setLuckMessage(null), 6000);
    return () => clearTimeout(id);
  }, [luckMessage]);

  const activeFilters = useMemo(() => filters.filter((f) => active.has(f.id)), [filters, active]);
  const results = useMemo(
    () => runDirectoryQuery(data.cafes, { text, filters: activeFilters, origin, maxKm, now }),
    [data.cafes, text, activeFilters, origin, maxKm, now],
  );
  const selected = results.find((r) => r.cafe.id === selectedId) ?? null;

  const toggle = (id: string) =>
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const select = useCallback((id: string) => setSelectedId(id), []);
  const deselect = useCallback(() => setSelectedId(null), []);

  // "Ver en el mapa" desde la lista: en el celular abre el mapa; en escritorio ya está a la vista.
  const showOnMap = useCallback((id: string) => {
    setSelectedId(id);
    setView("mapa");
  }, []);

  const pickOrigin = useCallback(
    (point: Parameters<typeof pick>[0]) => {
      pick(point);
      setPicking(false);
    },
    [pick],
  );

  // Quita la cafetería elegida para que el mapa se quede donde estás.
  function goToMe() {
    setSelectedId(null);
    locate();
  }

  function switchView(next: DirectoryView) {
    setView(next);
    setPicking(false);
    window.scrollTo(0, 0);
  }

  function feelingLucky() {
    const radius = maxKm ?? LUCKY_RADIUS_KM;
    const pick = pickLucky(results, toLocalMoment(new Date(), APP_TIME_ZONE), radius);
    if (pick.ok) {
      setLuckMessage(null);
      rememberDirectoryPlace(pick.result.cafe.slug);
      router.push(`/c/${pick.result.cafe.slug}?suerte=1`);
      return;
    }
    setLuckMessage(
      pick.reason === "none-near"
        ? `No hay cafeterías a menos de ${radius} km con estos filtros. Prueba quitar alguno o ampliar la distancia.`
        : `Ninguna cafetería a menos de ${radius} km está abierta ahora con estos filtros.`,
    );
  }

  const quickFilters = filters.filter(isQuickFilter);
  const moreFilters = filters.filter((f) => !isQuickFilter(f));
  const panelCount = moreFilters.filter((f) => active.has(f.id)).length + (maxKm !== null ? 1 : 0);
  const onMap = view === "mapa";

  const controls = (
    <SearchControls
      text={text}
      onText={setText}
      quickFilters={quickFilters}
      active={active}
      onToggle={toggle}
      panelCount={panelCount}
      showFilters={showFilters}
      onToggleFilters={() => setShowFilters((v) => !v)}
      onLucky={feelingLucky}
    />
  );
  const panel = showFilters ? (
    <FilterPanel
      moreFilters={moreFilters}
      active={active}
      onToggle={toggle}
      maxKm={maxKm}
      onMaxKm={setMaxKm}
      onClear={() => {
        setActive(new Set());
        setMaxKm(null);
      }}
    />
  ) : null;

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start lg:gap-6">
      {/* Columna de lista: en el celular se oculta en la vista de mapa. */}
      <div className={`${onMap ? "hidden lg:flex" : "flex"} min-w-0 flex-col gap-4`}>
        <div className="sticky top-0 z-10 -mx-5 bg-paper/95 px-5 pb-3 pt-2 backdrop-blur lg:top-16 lg:mx-0 lg:px-0">{controls}</div>
        {panel}

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="font-serif text-xl font-semibold" aria-live="polite">
            {results.length === 1 ? "1 cafetería" : `${results.length} cafeterías`}
          </p>
          <p className="text-sm font-bold text-forest">Más cercanas primero</p>
        </div>
        <LocationRow
          label={ORIGIN_LABELS[source]}
          showLocate={source !== "gps"}
          locating={locating}
          onLocate={goToMe}
          onPick={() => {
            setPicking(true);
            setView("mapa");
          }}
          message={geoMessage}
        />

        {results.length === 0 ? (
          <p className="rounded-3xl bg-cream p-4">Nada por aquí con esos filtros. Prueba con menos.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {results.map((r) => (
              <ResultCard
                key={r.cafe.id}
                result={r}
                now={now}
                selected={r.cafe.id === selectedId}
                onShowOnMap={() => showOnMap(r.cafe.id)}
              />
            ))}
          </ul>
        )}
      </div>

      {/* Mapa: pantalla completa en el celular (vista de mapa); columna fija en escritorio. */}
      <div
        className={`${onMap ? "fixed inset-0 z-20 bg-[#e9e1d2]" : "hidden"} lg:sticky lg:inset-auto lg:top-20 lg:z-0 lg:block lg:h-[calc(100dvh-7rem)]`}
      >
        <DirectoryMap
          results={results}
          origin={origin}
          originKnown={source !== "default"}
          selectedId={selected?.cafe.id ?? null}
          picking={picking}
          onSelect={select}
          onDeselect={deselect}
          onPickOrigin={pickOrigin}
          focusOffsetY={-90}
          className="lg:rounded-3xl lg:shadow-soft"
        >
          {/* Escritorio: tarjeta sobre el mapa. */}
          {selected && !picking ? (
            <div className="hidden lg:block">
              <MapPreviewCard result={selected} now={now} onClose={deselect} />
            </div>
          ) : null}
          {/* Escritorio: elegir tu punto sin salir del mapa. */}
          <div className="absolute right-3 top-3 hidden gap-2 lg:flex">
            <button
              type="button"
              onClick={() => setPicking((v) => !v)}
              className="min-h-10 rounded-full bg-card px-4 text-sm font-bold text-forest shadow-soft"
            >
              {picking ? "Cancelar" : "Elegir mi punto"}
            </button>
          </div>
        </DirectoryMap>

        {/* Celular: búsqueda y filtros flotando sobre el mapa. */}
        {onMap ? (
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] lg:hidden">
            <div className="pointer-events-auto">{controls}</div>
            {geoMessage ? (
              <p role="status" className="pointer-events-auto rounded-2xl bg-ink p-3 text-sm font-semibold text-paper">
                {geoMessage}
              </p>
            ) : null}
            {panel ? <div className="pointer-events-auto max-h-[55dvh] overflow-y-auto rounded-3xl">{panel}</div> : null}
            <div className="pointer-events-auto flex justify-end">
              <button
                type="button"
                onClick={() => setPicking((v) => !v)}
                className="min-h-10 rounded-full bg-card px-4 text-sm font-bold text-forest shadow-soft"
              >
                {picking ? "Cancelar" : "Elegir mi punto"}
              </button>
            </div>
          </div>
        ) : null}

        {onMap && !picking && !showFilters ? (
          <MapCarousel results={results} origin={origin} now={now} selectedId={selected?.cafe.id ?? null} onSelect={select} />
        ) : null}
      </div>

      {/* Botones flotantes del celular: cambiar de vista, tu ubicación y el dado. */}
      <div
        className={`pointer-events-none fixed inset-x-0 z-30 items-center justify-center px-5 lg:hidden ${
          onMap && showFilters ? "hidden" : "flex"
        } ${
          onMap ? "bottom-[15rem]" : "bottom-[calc(6.5rem+env(safe-area-inset-bottom))]"
        }`}
      >
        {onMap ? (
          <button
            type="button"
            aria-label="Usar mi ubicación"
            disabled={locating}
            onClick={goToMe}
            className="pointer-events-auto absolute left-5 flex size-12 items-center justify-center rounded-full bg-card text-forest shadow-[0_6px_16px_rgb(47_69_53/0.25)] disabled:opacity-60"
          >
            <CrosshairIcon size={22} />
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => switchView(onMap ? "lista" : "mapa")}
          className="pointer-events-auto flex min-h-12 items-center gap-2 rounded-full bg-ink px-5 font-extrabold text-paper shadow-[0_8px_20px_rgb(47_69_53/0.35)]"
        >
          {onMap ? <ListIcon size={20} /> : <MapIcon size={20} />}
          {onMap ? "Lista" : "Mapa"}
        </button>
        <button
          type="button"
          aria-label="Voy a tener suerte"
          onClick={feelingLucky}
          className="pointer-events-auto absolute right-5 flex size-15 items-center justify-center rounded-full bg-clay text-clay-ink shadow-[0_5px_0_#b8694d,0_12px_22px_rgb(58_34_25/0.25)] active:translate-y-0.5"
        >
          <DiceIcon size={28} />
        </button>
      </div>

      {luckMessage ? (
        <p
          role="status"
          className="fixed inset-x-4 top-[max(1rem,env(safe-area-inset-top))] z-40 mx-auto max-w-md rounded-2xl bg-ink p-4 text-paper shadow-[0_10px_24px_rgb(47_69_53/0.3)] lg:top-20"
        >
          {luckMessage}
        </p>
      ) : null}
    </div>
  );
}

function SearchControls({
  text,
  onText,
  quickFilters,
  active,
  onToggle,
  panelCount,
  showFilters,
  onToggleFilters,
  onLucky,
}: {
  text: string;
  onText: (v: string) => void;
  quickFilters: FilterSpec[];
  active: Set<string>;
  onToggle: (id: string) => void;
  panelCount: number;
  showFilters: boolean;
  onToggleFilters: () => void;
  onLucky: () => void;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex gap-2">
        <label className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-card px-4 shadow-soft focus-within:ring-2 focus-within:ring-forest/30">
          <SearchIcon size={20} className="shrink-0 text-matcha" />
          <input
            type="search"
            aria-label="Buscar"
            placeholder="Café, colonia o bebida"
            value={text}
            onChange={(e) => onText(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-forest/60 focus:outline-none"
          />
        </label>
        <button
          type="button"
          aria-label={panelCount ? `Más filtros (${panelCount} activos)` : "Más filtros"}
          aria-expanded={showFilters}
          onClick={onToggleFilters}
          className={`relative flex size-12 shrink-0 items-center justify-center rounded-full shadow-soft ${
            showFilters || panelCount ? "bg-forest text-paper" : "bg-card text-ink"
          }`}
        >
          <SlidersIcon size={20} />
          {panelCount ? (
            <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-clay text-xs font-extrabold text-clay-ink">
              {panelCount}
            </span>
          ) : null}
        </button>
        <Button variant="special" onClick={onLucky} className="hidden shrink-0 items-center gap-2 rounded-full lg:flex">
          <DiceIcon size={20} />
          Suerte
        </Button>
      </div>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Filtros rápidos">
        {quickFilters.map((f) => (
          <Chip key={f.id} active={active.has(f.id)} onClick={() => onToggle(f.id)}>
            {f.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}

function FilterPanel({
  moreFilters,
  active,
  onToggle,
  maxKm,
  onMaxKm,
  onClear,
}: {
  moreFilters: FilterSpec[];
  active: Set<string>;
  onToggle: (id: string) => void;
  maxKm: number | null;
  onMaxKm: (km: number | null) => void;
  onClear: () => void;
}) {
  const groups = (["bebida", "amenidad"] as const).map((g) => ({ group: g, specs: moreFilters.filter((f) => f.group === g) }));
  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
      {groups.map(({ group, specs }) =>
        specs.length ? (
          <fieldset key={group}>
            <legend className="mb-2 font-semibold">{GROUP_LABELS[group]}</legend>
            <div className="flex flex-wrap gap-2">
              {specs.map((f) => (
                <Chip key={f.id} active={active.has(f.id)} onClick={() => onToggle(f.id)}>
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
          <Chip active={maxKm === null} onClick={() => onMaxKm(null)}>
            Cualquiera
          </Chip>
          {DISTANCE_OPTIONS_KM.map((d) => (
            <Chip key={d} active={maxKm === d} onClick={() => onMaxKm(d)}>
              {d} km
            </Chip>
          ))}
        </div>
      </fieldset>
      {active.size > 0 || maxKm !== null ? (
        <Button variant="ghost" onClick={onClear} className="self-start">
          Quitar filtros
        </Button>
      ) : null}
    </div>
  );
}

function LocationRow({
  label,
  showLocate,
  locating,
  onLocate,
  onPick,
  message,
}: {
  label: string;
  showLocate: boolean;
  locating: boolean;
  onLocate: () => void;
  onPick: () => void;
  message: string | null;
}) {
  return (
    <div className="-mt-2 flex flex-col gap-1 text-sm text-forest">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex items-center gap-1 font-semibold">
          <PinIcon size={16} />
          {label}
        </span>
        {showLocate ? (
          <button type="button" disabled={locating} onClick={onLocate} className="min-h-9 font-bold underline disabled:opacity-60">
            {locating ? "Buscando…" : "Usar mi ubicación"}
          </button>
        ) : null}
        <button type="button" onClick={onPick} className="min-h-9 font-bold underline lg:hidden">
          Elegir en el mapa
        </button>
      </div>
      {message ? <p>{message}</p> : null}
    </div>
  );
}

function ResultCard({
  result: { cafe, distanceKm },
  now,
  selected,
  onShowOnMap,
}: {
  result: DirectoryResult;
  now: LocalMoment;
  selected: boolean;
  onShowOnMap: () => void;
}) {
  const state = openState(cafe, now);
  const photo = cafe.photos[0];
  const today = scheduleHappenings(cafe.happenings, now, 0)[0];
  const meta = [cafe.neighborhood, cafe.priceLevel ? PRICE_LEVEL_LABELS[cafe.priceLevel] : null].filter(Boolean).join(" · ");
  return (
    <li className={`relative rounded-3xl bg-card p-2 shadow-soft transition-shadow ${selected ? "ring-2 ring-forest" : ""}`}>
      <Link
        href={`/c/${cafe.slug}`}
        onClick={() => rememberDirectoryPlace(cafe.slug)}
        className={`flex gap-3 ${photo ? "flex-col" : "items-center"} rounded-2xl focus-visible:outline-2 focus-visible:outline-forest`}
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo.url} alt="" loading="lazy" className="h-36 w-full rounded-2xl object-cover" />
        ) : (
          <NoPhoto cafe={cafe} className="size-18" />
        )}
        <span className={`flex min-w-0 flex-1 flex-col gap-1 ${photo ? "px-2 pb-2" : "pr-20"}`}>
          <span className="font-serif text-lg font-semibold leading-tight">{cafe.name}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-forest">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${state === "open" ? "bg-leaf text-ink" : "bg-cream text-forest"}`}
            >
              {OPEN_STATE_LABELS[state]}
            </span>
            {meta}
          </span>
          {today ? (
            <span className="truncate text-sm font-semibold text-matcha">
              <NamedIcon icon={today.happening.kind.icon} size={16} className="mr-1 inline-block align-[-3px]" /> Hoy: {today.happening.title}
            </span>
          ) : null}
        </span>
      </Link>
      <button
        type="button"
        onClick={onShowOnMap}
        aria-label={`Ver ${cafe.name} en el mapa, a ${formatDistance(distanceKm)}`}
        className={`absolute right-3 flex min-h-10 items-center gap-1 rounded-full bg-paper px-3 text-sm font-extrabold text-forest ${
          photo ? "top-3 shadow-soft" : "top-1/2 -translate-y-1/2"
        }`}
      >
        <PinIcon size={15} />
        {formatDistance(distanceKm)}
      </button>
    </li>
  );
}

/**
 * Carrusel de tarjetas sobre el mapa del celular. Tocar un pin lo desliza a su tarjeta;
 * deslizar el carrusel elige la cafetería que queda al centro.
 */
function MapCarousel({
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
                  {[cafe.neighborhood, cafe.priceLevel ? PRICE_LEVEL_LABELS[cafe.priceLevel] : null].filter(Boolean).join(" · ")}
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
