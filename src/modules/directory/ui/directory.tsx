"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toLocalMoment, type LocalMoment } from "@/modules/cafes/domain";
import { SuggestCafe } from "@/modules/suggestions";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { Collapse } from "@/shared/ui/collapse";
import { CrosshairIcon, DiceIcon, ListIcon, MapIcon } from "@/shared/ui/icons";
import { buildFilters, OPEN_NOW_ID } from "../domain/filters";
import { describeHoursOn, describeWindow, hoursFilter, lacksHours, type HoursWindow } from "../domain/hours-window";
import { LUCKY_RADIUS_KM, pickLucky } from "../domain/lucky";
import { runDirectoryQuery } from "../domain/query";
import type { DirectoryData } from "../domain/types";
import { parseDirectoryParams, serializeDirectoryParams, type DirectoryView } from "../domain/url-state";
import { FilterPanel, isQuickFilter, SearchControls } from "./directory-filters";
import { DirectoryMap } from "./directory-map";
import { HoursSheet } from "./hours-sheet";
import { LocationRow } from "./location-row";
import { MapCarousel } from "./map-carousel";
import { MapPreviewCard } from "./map-preview-card";
import { ResultCard } from "./result-card";
import { rememberDirectoryPlace, takeScrollFor } from "./return-place";
import { useLuckyRoll } from "./use-lucky-roll";
import { useNow } from "./use-now";
import { ORIGIN_LABELS, useOrigin } from "./use-origin";
import { useTrackSearch } from "./use-track-search";

/**
 * Directorio público. En el celular abre en la lista, con búsqueda y filtros fijos arriba,
 * y un botón lleva al mapa a pantalla completa con un carrusel ligado a los pines.
 * En pantallas grandes, lista y mapa van lado a lado. El dado de "Voy a tener suerte"
 * siempre está a la mano.
 */
export function Directory({ data, serverNow }: { data: DirectoryData; serverNow: Promise<LocalMoment> }) {
  const { rolling, rollTo } = useLuckyRoll();
  // Al llegar (o regresar de una ficha con Atrás) la dirección trae tus filtros y la vista.
  const searchParams = useSearchParams();
  const [initialState] = useState(() => parseDirectoryParams(Object.fromEntries(searchParams)));
  const filters = useMemo(() => buildFilters(data.categories, data.attributes), [data]);
  const [text, setText] = useState(initialState.text);
  const [active, setActive] = useState<Set<string>>(() => new Set(initialState.filterIds));
  const [hours, setHours] = useState<HoursWindow | null>(initialState.hours);
  const [choosingHours, setChoosingHours] = useState(false);
  const [maxKm, setMaxKm] = useState<number | null>(initialState.maxKm);
  const [view, setView] = useState<DirectoryView>(initialState.view);
  // Si vienes con filtros del panel ya puestos, el panel abre para que los veas.
  const [showFilters, setShowFilters] = useState(
    () => initialState.maxKm !== null || filters.some((f) => !isQuickFilter(f) && initialState.filterIds.includes(f.id)),
  );
  const { origin, source, locating, message: geoMessage, locate, pick } = useOrigin();
  const [picking, setPicking] = useState(false);
  const now = useNow(serverNow);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [luckMessage, setLuckMessage] = useState<string | null>(null);

  // La búsqueda, los filtros y la vista viven en la dirección, para volver a ellos desde una ficha.
  useEffect(() => {
    const query = serializeDirectoryParams({ text, filterIds: [...active], hours, maxKm, view });
    if (query !== window.location.search) window.history.replaceState(null, "", window.location.pathname + query);
  }, [text, active, hours, maxKm, view]);

  // Si regresas de una ficha, vuelves a la misma altura de la página.
  useEffect(() => {
    const y = takeScrollFor(window.location.pathname + window.location.search);
    if (y === null) return;
    const frame = requestAnimationFrame(() => window.scrollTo(0, y));
    return () => cancelAnimationFrame(frame);
  }, []);

  // El aviso de la suerte se va solo.
  useEffect(() => {
    if (!luckMessage) return;
    const id = setTimeout(() => setLuckMessage(null), 6000);
    return () => clearTimeout(id);
  }, [luckMessage]);

  const activeFilters = useMemo(() => filters.filter((f) => active.has(f.id)), [filters, active]);
  const search = useCallback(
    (window: HoursWindow | null) =>
      runDirectoryQuery(data.cafes, {
        text,
        filters: window ? [...activeFilters, hoursFilter(window)] : activeFilters,
        origin,
        maxKm,
        now,
      }),
    [data.cafes, text, activeFilters, origin, maxKm, now],
  );
  const results = useMemo(() => search(hours), [search, hours]);
  // Las que quizá sí abren a esa hora, pero no tienen horario capturado.
  const withoutHours = useMemo(
    () => (hours ? search(null).filter((r) => lacksHours(r.cafe, hours, now)).length : 0),
    [search, hours, now],
  );
  useTrackSearch({ cafes: data.cafes, text, activeFilters, byHours: hours !== null, now });
  const selected = results.find((r) => r.cafe.id === selectedId) ?? null;

  const toggle = (id: string) => {
    if (id === OPEN_NOW_ID) setHours(null);
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // "Abierto ahora" y un horario elegido se sustituyen: juntos casi siempre dejarían la lista vacía.
  function changeHours(next: HoursWindow | null) {
    setHours(next);
    if (next) setActive((prev) => new Set([...prev].filter((id) => id !== OPEN_NOW_ID)));
    setChoosingHours(false);
  }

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
    const pick = pickLucky(results, hours ? null : toLocalMoment(new Date(), APP_TIME_ZONE), radius);
    if (pick.ok) {
      setLuckMessage(null);
      rememberDirectoryPlace(pick.result.cafe.slug);
      rollTo(pick.result.cafe.slug);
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
      hoursLabel={hours && describeWindow(hours, now)}
      onHours={() => setChoosingHours(true)}
      panelCount={panelCount}
      showFilters={showFilters}
      onToggleFilters={() => setShowFilters((v) => !v)}
      onLucky={feelingLucky}
      rolling={rolling}
    />
  );
  const panel = (
    <FilterPanel
      moreFilters={moreFilters}
      active={active}
      onToggle={toggle}
      maxKm={maxKm}
      onMaxKm={setMaxKm}
      canClear={active.size > 0 || hours !== null || maxKm !== null}
      onClear={() => {
        setActive(new Set());
        setHours(null);
        setMaxKm(null);
      }}
    />
  );

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start lg:gap-6">
      {/* Columna de lista: en el celular se oculta en la vista de mapa. */}
      <div className={`${onMap ? "hidden lg:flex" : "flex"} min-w-0 flex-col gap-4`}>
        <div className="sticky top-0 z-10 -mx-5 bg-paper/95 px-5 pb-3 pt-2 backdrop-blur lg:top-16 lg:mx-0 lg:px-0">{controls}</div>
        <Collapse open={showFilters} className={showFilters ? "" : "-mb-4"}>
          {panel}
        </Collapse>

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

        {withoutHours > 0 ? (
          <p className="text-sm text-forest">
            {withoutHours === 1 ? "1 cafetería no aparece" : `${withoutHours} cafeterías no aparecen`} porque aún no tenemos su horario.
          </p>
        ) : null}

        {results.length === 0 ? (
          <p className="rounded-3xl bg-cream p-4">Nada por aquí con esos filtros. Prueba con menos.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {results.map((r) => (
              <ResultCard
                key={r.cafe.id}
                result={r}
                now={now}
                hoursNote={hours && describeHoursOn(r.cafe, hours, now)}
                selected={r.cafe.id === selectedId}
                onShowOnMap={() => showOnMap(r.cafe.id)}
              />
            ))}
          </ul>
        )}
        {/* En el celular deja libre lo que tapan los botones flotantes. */}
        <div className="mb-12 flex flex-col lg:mb-0">
          <SuggestCafe search={results.length === 0 ? text.trim() : ""} />
        </div>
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
            {showFilters ? <div className="pointer-events-auto max-h-[55dvh] overflow-y-auto rounded-3xl motion-safe:animate-drop-in">{panel}</div> : null}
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
          <DiceIcon size={28} className={rolling ? "animate-roll" : undefined} />
        </button>
      </div>

      <HoursSheet
        open={choosingHours}
        value={hours}
        now={now}
        countFor={(window) => search(window).length}
        onChange={changeHours}
        onClose={() => setChoosingHours(false)}
      />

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
