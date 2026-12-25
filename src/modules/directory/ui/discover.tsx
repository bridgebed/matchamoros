"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { toLocalMoment, type LocalMoment } from "@/modules/cafes/domain";
import { describeWhen, scheduleHappenings } from "@/modules/happenings/domain";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { slideTo } from "@/shared/lib/view-transition";
import { AppLink } from "@/shared/ui/app-link";
import { NamedIcon } from "@/shared/ui/named-icon";
import { BeanIcon, ChevronIcon, DiceIcon, SearchIcon } from "@/shared/ui/icons";
import { Photo } from "@/shared/ui/photo";
import { buildFilters, isOpenNow, type FilterSpec } from "../domain/filters";
import { formatDistance } from "../domain/geo";
import { LUCKY_RADIUS_KM, pickLucky } from "../domain/lucky";
import { runDirectoryQuery } from "../domain/query";
import type { DirectoryData } from "../domain/types";
import { CafeLink } from "./cafe-link";
import { NoPhoto } from "./no-photo";
import { useLuckyRoll } from "./use-lucky-roll";
import { useNow } from "./use-now";
import { ORIGIN_LABELS, useOrigin } from "./use-origin";

const TILE_TINTS = ["bg-leaf", "bg-sky/60", "bg-[#f2d3c4]", "bg-cream"];
const MAX_NEAR = 8;
const MAX_COLLECTIONS = 6;

/**
 * Portada para antojarse: "Voy a tener suerte" como protagonista, las abiertas más
 * cerca, lo que pasa esta semana y colecciones que abren el directorio ya filtrado.
 */
export function Discover({ data, serverNow }: { data: DirectoryData; serverNow: Promise<LocalMoment> }) {
  const router = useRouter();
  const { rolling, rollTo } = useLuckyRoll();
  const { origin, source, locating, message: geoMessage, locate } = useOrigin();
  const now = useNow(serverNow);
  const [query, setQuery] = useState("");
  const [luckMessage, setLuckMessage] = useState<string | null>(null);

  const filters = useMemo(() => buildFilters(data.categories, data.attributes), [data]);
  const all = useMemo(
    () => runDirectoryQuery(data.cafes, { text: "", filters: [], origin, maxKm: null, now }),
    [data.cafes, origin, now],
  );
  const openNear = all.filter((r) => isOpenNow(r.cafe, now)).slice(0, MAX_NEAR);
  const near = openNear.length > 0 ? openNear : all.slice(0, MAX_NEAR);

  const thisWeek = useMemo(
    () =>
      scheduleHappenings(
        all.flatMap((r) => r.cafe.happenings.map((h) => ({ ...h, cafeName: r.cafe.name, cafeSlug: r.cafe.slug, featured: r.cafe.featured }))),
        now,
        7,
      )
        // Las destacadas primero; dentro de cada grupo se conserva el orden por fecha.
        .sort((a, b) => Number(b.happening.featured) - Number(a.happening.featured))
        .slice(0, 8),
    [all, now],
  );

  // Colecciones: los filtros de bebida y amenidades que sí tienen cafeterías, de más a menos.
  const collections = useMemo(
    () =>
      filters
        .filter((f): f is FilterSpec => f.group === "bebida" || f.group === "amenidad")
        .map((f) => ({ filter: f, count: data.cafes.filter((c) => f.test(c, { now })).length }))
        .filter((c) => c.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, MAX_COLLECTIONS),
    [filters, data.cafes, now],
  );

  function feelingLucky() {
    const pick = pickLucky(all, toLocalMoment(new Date(), APP_TIME_ZONE), LUCKY_RADIUS_KM);
    if (pick.ok) {
      rollTo(pick.result.cafe.slug);
      return;
    }
    setLuckMessage(
      pick.reason === "none-near"
        ? `No hay cafeterías a menos de ${LUCKY_RADIUS_KM} km de ti.`
        : `Ninguna cafetería a menos de ${LUCKY_RADIUS_KM} km está abierta ahora. Prueba más tarde.`,
    );
  }

  function search(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    slideTo("next", () => router.push(q ? `/directorio?q=${encodeURIComponent(q)}` : "/directorio"));
  }

  return (
    <div className="flex flex-col gap-7">
      <form role="search" onSubmit={search} className="lg:max-w-xl">
        <label className="flex min-h-13 items-center gap-2.5 rounded-full bg-card px-4 shadow-soft focus-within:ring-2 focus-within:ring-forest/30">
          <SearchIcon size={20} className="shrink-0 text-matcha" />
          <input
            type="search"
            aria-label="Buscar cafeterías"
            placeholder="Café, colonia o bebida"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            enterKeyHint="search"
            className="min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-forest/60 focus:outline-none"
          />
        </label>
      </form>

      <div className="flex flex-col gap-7 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-8">
        <section className="relative flex flex-col justify-center gap-3 overflow-hidden rounded-[2rem] bg-clay p-6 text-clay-ink lg:p-8">
          <span aria-hidden className="absolute -right-8 -top-6 rotate-[25deg] opacity-25">
            <BeanIcon size={130} />
          </span>
          <h2 className="relative font-serif text-[1.7rem] font-semibold leading-tight lg:text-4xl">¿No te decides?</h2>
          <p className="relative max-w-xs font-semibold">
            Tiro el dado y te mando a una cafetería abierta a menos de {LUCKY_RADIUS_KM} km.
          </p>
          <button
            type="button"
            onClick={feelingLucky}
            className="relative mt-1 flex min-h-12 items-center gap-2 self-start rounded-2xl bg-clay-ink px-5 font-extrabold text-paper active:translate-y-0.5"
          >
            <DiceIcon size={22} className={rolling ? "animate-roll" : undefined} />
            Voy a tener suerte
          </button>
          {luckMessage ? (
            <p role="status" className="relative rounded-2xl bg-card/80 p-3 text-sm font-semibold">
              {luckMessage}
            </p>
          ) : null}
        </section>

        {collections.length > 0 ? (
          <section aria-labelledby="antojos" className="flex flex-col gap-3">
            <h2 id="antojos" className="font-serif text-xl font-semibold">
              Para cada antojo
            </h2>
            <ul className="grid grid-cols-2 gap-2.5 lg:gap-3">
              {collections.map(({ filter, count }, i) => (
                <li key={filter.id}>
                  <AppLink
                    href={`/directorio?f=${encodeURIComponent(filter.id)}`}
                    className={`flex h-24 flex-col justify-between rounded-3xl p-3.5 transition active:scale-[0.97] ${TILE_TINTS[i % TILE_TINTS.length]}`}
                  >
                    <BeanIcon size={16} />
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-extrabold leading-tight">{filter.label}</span>
                      <span className="text-sm font-bold">{count}</span>
                    </span>
                  </AppLink>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <div
        className={`flex flex-col gap-7 lg:gap-8 ${thisWeek.length > 0 ? "lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]" : ""}`}
      >
        <section aria-labelledby="cerca" className="flex min-w-0 flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="cerca" className="font-serif text-xl font-semibold">
              {openNear.length > 0 ? "Abiertas cerca de ti" : "Cerca de ti"}
            </h2>
            <AppLink href="/directorio?vista=mapa" className="min-h-9 text-sm font-extrabold text-forest underline">
              Ver mapa
            </AppLink>
          </div>
          <p className="-mt-2 text-sm text-forest">
            {ORIGIN_LABELS[source]}
            {source !== "gps" ? (
              <>
                {" · "}
                <button type="button" disabled={locating} onClick={locate} className="min-h-9 font-bold underline disabled:opacity-60">
                  {locating ? "Buscando…" : "Usar mi ubicación"}
                </button>
              </>
            ) : null}
          </p>
          {geoMessage ? (
            <p role="status" className="text-sm font-bold text-forest">
              {geoMessage}
            </p>
          ) : null}
          <ul className="-mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-1 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
            {near.map(({ cafe, distanceKm }) => {
              const photo = cafe.photos[0];
              const open = isOpenNow(cafe, now);
              return (
                <li key={cafe.id} className="w-38 shrink-0 snap-start lg:w-auto">
                  <CafeLink cafe={cafe} className="flex flex-col gap-1.5">
                    {photo ? (
                      <Photo src={photo.url} sizes="(min-width: 1024px) 200px, 152px" className="h-28 w-full rounded-2xl object-cover lg:h-32" />
                    ) : (
                      <NoPhoto cafe={cafe} className="h-28 w-full lg:h-32" />
                    )}
                    <span className="font-serif font-semibold leading-tight">{cafe.name}</span>
                    <span className="text-sm text-forest">
                      {open ? <b className="text-matcha">Abierto</b> : "Cerrado"} · {formatDistance(distanceKm)}
                    </span>
                  </CafeLink>
                </li>
              );
            })}
          </ul>
        </section>

        {thisWeek.length > 0 ? (
          <section aria-labelledby="semana" className="flex min-w-0 flex-col gap-3">
            <h2 id="semana" className="font-serif text-xl font-semibold">
              Esta semana
            </h2>
            <ul className="-mx-5 flex snap-x scroll-px-5 gap-2.5 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
              {thisWeek.map(({ happening: h, status }) => (
                <li key={h.id} className="w-64 shrink-0 snap-start lg:w-auto">
                  <AppLink href={`/c/${h.cafeSlug}`} className="flex h-full flex-col gap-1 rounded-3xl bg-leaf p-3.5">
                    <span className="text-sm font-bold text-forest">
                      <NamedIcon icon={h.kind.icon} size={16} className="mr-1 inline-block align-[-3px]" /> {h.cafeName}
                      {h.featured ? <span className="ml-2 rounded-full bg-card px-2 py-0.5 text-xs font-extrabold text-ink">Destacado</span> : null}
                    </span>
                    <span className="font-serif text-lg font-semibold leading-tight">{h.title}</span>
                    <span className={`mt-auto text-sm ${status.state === "now" ? "font-bold text-matcha" : "text-forest"}`}>
                      {describeWhen(h, status, now)}
                    </span>
                  </AppLink>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <AppLink
        href="/directorio"
        className="flex min-h-13 items-center justify-center gap-1 rounded-2xl border-2 border-forest font-extrabold text-forest lg:max-w-sm"
      >
        Ver las {data.cafes.length} cafeterías
        <ChevronIcon size={18} />
      </AppLink>
    </div>
  );
}
