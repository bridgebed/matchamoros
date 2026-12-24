"use client";

import { useState } from "react";
import { DAY_NAME, WEEK_ORDER, type Weekday } from "@/modules/cafes/domain";
import { Field, Select, TextInput } from "@/shared/ui/form";
import { Segmented } from "@/shared/ui/segmented";
import type { PostFormat, PostStyle } from "../domain/content";
import { buildListCaption, defaultListTitle, LIST_KIND_LABELS, listCandidates, MAX_LIST, type ListCafe, type ListKind } from "../domain/lists";
import { PostCopy, PostPreview, StylePicker, useSiteUrl } from "./post-output";

/** Listas como "Domingo tempranero": el catálogo propone el orden y se elige cuáles salen. */
export function ListStudio({ cafes }: { cafes: ListCafe[] }) {
  const highlights = [...new Set(cafes.flatMap((c) => c.highlights))].sort((a, b) => a.localeCompare(b, "es"));
  const [kind, setKind] = useState<ListKind>("temprano");
  const [day, setDay] = useState<Weekday>(0);
  const [highlight, setHighlight] = useState(highlights[0] ?? "");
  const [format, setFormat] = useState<PostFormat>("post");
  const [style, setStyle] = useState<PostStyle>("diario");
  const [title, setTitle] = useState("");
  /** null = las primeras que propone el catálogo. */
  const [chosen, setChosen] = useState<string[] | null>(null);

  const options = { kind, day, highlight };
  const candidates = listCandidates(cafes, options);
  const selected = chosen ?? (kind === "mano" ? [] : candidates.slice(0, MAX_LIST).map((c) => c.id));
  const entries = candidates.filter((c) => selected.includes(c.id));
  const heading = title.trim() || defaultListTitle(options);
  const link = useSiteUrl("/directorio");
  const byHours = kind === "temprano" || kind === "tarde";

  const toggle = (id: string) => setChosen(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);

  return (
    <>
      <Field label="Qué cafeterías" htmlFor="list-kind">
        <Select
          id="list-kind"
          value={kind}
          onChange={(e) => {
            setKind(e.target.value as ListKind);
            setChosen(null);
          }}
        >
          {(Object.keys(LIST_KIND_LABELS) as ListKind[])
            .filter((k) => k !== "caracteristica" || highlights.length > 0)
            .map((k) => (
              <option key={k} value={k}>
                {LIST_KIND_LABELS[k]}
              </option>
            ))}
        </Select>
      </Field>
      {byHours ? (
        <Field label="Día" htmlFor="list-day">
          <Select
            id="list-day"
            value={day}
            onChange={(e) => {
              setDay(Number(e.target.value) as Weekday);
              setChosen(null);
            }}
          >
            {WEEK_ORDER.map((d) => (
              <option key={d} value={d}>
                {DAY_NAME[d]}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      {kind === "caracteristica" ? (
        <Field label="Característica" htmlFor="list-highlight">
          <Select
            id="list-highlight"
            value={highlight}
            onChange={(e) => {
              setHighlight(e.target.value);
              setChosen(null);
            }}
          >
            {highlights.map((h) => (
              <option key={h}>{h}</option>
            ))}
          </Select>
        </Field>
      ) : null}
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

      {entries.length ? (
        <PostPreview slides={[{ kind: "list", title: heading, rows: entries.map(({ name, place, value }) => ({ name, place, value })) }]} format={format} style={style} photoUrl={null} slug="lista" />
      ) : (
        <p className="rounded-2xl bg-leaf p-4 font-bold text-forest">
          {candidates.length ? "Marca abajo las cafeterías que quieres en la lista." : "Ninguna cafetería pública tiene ese dato todavía."}
        </p>
      )}

      {candidates.length ? (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 font-semibold text-ink">
            Cafeterías ({entries.length} de {MAX_LIST})
          </legend>
          <ul className="rounded-3xl bg-card px-4 py-2 shadow-soft">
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
      ) : null}

      {entries.length ? <PostCopy format={format} caption={buildListCaption(heading, entries, kind, link)} link={link} /> : null}
    </>
  );
}
