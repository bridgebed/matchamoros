"use client";

import { useState } from "react";
import { DEFAULT_STYLE, type CafeColor } from "@/modules/cafe-style/domain";
import { DAY_NAME, WEEK_ORDER, type Weekday } from "@/modules/cafes/domain";
import { formatShortDate, weekdayOf } from "@/shared/lib/datetime";
import { Field, Select, TextInput } from "@/shared/ui/form";
import { Segmented } from "@/shared/ui/segmented";
import type { PostFormat, PostStyle } from "../domain/content";
import {
  buildListCaption,
  defaultListTitle,
  LIST_KIND_LABELS,
  listCandidates,
  MAX_LIST,
  NO_FILTERS,
  placeOf,
  specialDates,
  type ListCafe,
  type ListKind,
  type ListOptions,
} from "../domain/lists";
import { PostColorPicker, PostCopy, PostPreview, ShowToggles, StylePicker, useSiteUrl } from "./post-output";

const sorted = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b, "es"));

/** Listas como "Domingo tempranero": se elige el dato, se filtra el catálogo y se marcan cuáles salen. */
export function ListStudio({ cafes }: { cafes: ListCafe[] }) {
  const highlights = sorted(cafes.flatMap((c) => c.highlights));
  const places = sorted(cafes.map(placeOf));
  const dates = specialDates(cafes);
  const [options, setOptions] = useState<ListOptions>({ kind: "temprano", day: 0, date: dates[0] ?? "", product: "", ...NO_FILTERS });
  const [format, setFormat] = useState<PostFormat>("post");
  const [style, setStyle] = useState<PostStyle>("diario");
  const [color, setColor] = useState<CafeColor>(DEFAULT_STYLE.color);
  const [title, setTitle] = useState("");
  const [hidden, setHidden] = useState<string[]>([]);
  /** null = las primeras que propone el catálogo. */
  const [chosen, setChosen] = useState<string[] | null>(null);

  const { kind, day, date, product, place, highlight, maxPrice } = options;
  const change = (patch: Partial<ListOptions>) => {
    setOptions({ ...options, ...patch });
    setChosen(null);
  };
  const available: Record<ListKind, boolean> = {
    temprano: true,
    tarde: true,
    fecha: dates.length > 0,
    producto: cafes.some((c) => c.menu.length > 0),
    promos: cafes.some((c) => c.happenings.length > 0),
    cafeterias: true,
  };

  const filtered = Boolean(place || highlight || maxPrice);
  const candidates = listCandidates(cafes, options);
  const selected = chosen ?? (kind === "cafeterias" && !filtered ? [] : candidates.slice(0, MAX_LIST).map((c) => c.id));
  const entries = candidates
    .filter((c) => selected.includes(c.id))
    .map((e) => ({ ...e, place: hidden.includes("place") ? "" : e.place, value: hidden.includes("value") ? "" : e.value }));
  const heading = title.trim() || defaultListTitle(options);
  const link = useSiteUrl("/directorio");

  const toggle = (id: string) => setChosen(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);

  return (
    <>
      <Field label="Qué quieres mostrar" htmlFor="list-kind">
        <Select id="list-kind" value={kind} onChange={(e) => change({ kind: e.target.value as ListKind })}>
          {(Object.keys(LIST_KIND_LABELS) as ListKind[])
            .filter((k) => available[k])
            .map((k) => (
              <option key={k} value={k}>
                {LIST_KIND_LABELS[k]}
              </option>
            ))}
        </Select>
      </Field>
      {kind === "temprano" || kind === "tarde" ? (
        <Field label="Día" htmlFor="list-day">
          <Select id="list-day" value={day} onChange={(e) => change({ day: Number(e.target.value) as Weekday })}>
            {WEEK_ORDER.map((d) => (
              <option key={d} value={d}>
                {DAY_NAME[d]}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      {kind === "fecha" ? (
        <Field label="Fecha" htmlFor="list-date" hint="Solo salen las cafeterías que ya tienen capturado su horario de ese día.">
          <Select id="list-date" value={date} onChange={(e) => change({ date: e.target.value })}>
            {dates.map((d) => (
              <option key={d} value={d}>
                {DAY_NAME[weekdayOf(d) as Weekday]} {formatShortDate(d)}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      {kind === "producto" ? (
        <Field label="Producto" htmlFor="list-product" hint="Se busca en los menús capturados.">
          <TextInput id="list-product" type="search" value={product} placeholder="Matcha" maxLength={40} onChange={(e) => change({ product: e.target.value })} />
        </Field>
      ) : null}

      <fieldset className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
        <legend className="sr-only">Filtros</legend>
        <p aria-hidden className="font-extrabold">
          Filtros
        </p>
        {highlights.length ? (
          <Field label="Característica" htmlFor="list-highlight">
            <Select id="list-highlight" value={highlight} onChange={(e) => change({ highlight: e.target.value })}>
              <option value="">Cualquiera</option>
              {highlights.map((h) => (
                <option key={h}>{h}</option>
              ))}
            </Select>
          </Field>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Colonia" htmlFor="list-place">
            <Select id="list-place" value={place} onChange={(e) => change({ place: e.target.value })}>
              <option value="">Todas</option>
              {places.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </Select>
          </Field>
          <Field label="Precio" htmlFor="list-price">
            <Select id="list-price" value={maxPrice} onChange={(e) => change({ maxPrice: Number(e.target.value) })}>
              <option value={0}>Todos</option>
              <option value={1}>Solo $</option>
              <option value={2}>Hasta $$</option>
              <option value={3}>Hasta $$$</option>
            </Select>
          </Field>
        </div>
      </fieldset>

      <Field label="Título" htmlFor="list-title">
        <TextInput id="list-title" value={title} placeholder={defaultListTitle(options)} maxLength={40} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Segmented
        label="Formato"
        value={format}
        onChange={(v) => v && setFormat(v)}
        options={[
          { value: "post", label: "Post" },
          { value: "historia", label: "Historia" },
        ]}
      />
      <StylePicker value={style} onChange={setStyle} />
      <PostColorPicker value={color} onChange={setColor} />

      {entries.length ? (
        <PostPreview
          slides={[{ kind: "list", title: heading, rows: entries.map(({ name, place, value }) => ({ name, place, value })) }]}
          format={format}
          style={style}
          color={color}
          photoUrl={null}
          slug="lista"
        />
      ) : (
        <p role="status" className="rounded-2xl bg-leaf p-4 font-bold text-forest">
          {candidates.length
            ? "Marca abajo las que quieres en la lista."
            : kind === "producto" && !product.trim()
              ? "Escribe un producto para buscarlo."
              : "Nada coincide. Prueba con menos filtros."}
        </p>
      )}

      {candidates.length ? (
        <>
          <ShowToggles
            label="Qué se muestra"
            options={[
              { key: "place", label: kind === "promos" ? "Cafetería y fecha" : kind === "producto" ? "Nombre del producto" : "Colonia", on: !hidden.includes("place") },
              ...(candidates.some((c) => c.value)
                ? [{ key: "value", label: kind === "promos" || kind === "producto" ? "Precio" : "Hora", on: !hidden.includes("value") }]
                : []),
            ]}
            onToggle={(key) => setHidden(hidden.includes(key) ? hidden.filter((h) => h !== key) : [...hidden, key])}
          />
          <fieldset>
            <legend className="mb-1.5 font-semibold text-ink">
              Salen {entries.length} de {candidates.length} (máximo {MAX_LIST})
            </legend>
            <ul className="max-h-96 overflow-y-auto rounded-3xl bg-card px-4 py-2 shadow-soft">
              {candidates.map((c) => {
                const checked = selected.includes(c.id);
                return (
                  <li key={c.id}>
                    <label className="flex min-h-12 items-center gap-3 has-disabled:opacity-50">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!checked && entries.length >= MAX_LIST}
                        onChange={() => toggle(c.id)}
                        className="size-5 shrink-0 accent-forest"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold leading-tight">{c.name}</span>
                        <span className="text-sm text-forest">{c.place}</span>
                      </span>
                      <span className="text-sm font-extrabold text-clay-deep">{c.value}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        </>
      ) : null}

      {entries.length ? <PostCopy key={kind} format={format} caption={buildListCaption(heading, entries, options, link)} link={link} /> : null}
    </>
  );
}
