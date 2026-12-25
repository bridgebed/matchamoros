"use client";

/* eslint-disable @next/next/no-img-element -- vistas previas locales (blob:), next/image no aplica */
import { useEffect, useState } from "react";
import { DEFAULT_STYLE, type CafeColor } from "@/modules/cafe-style/domain";
import { SpecialDaysEditor } from "@/modules/cafes";
import { describeSpecialDay, specialDayLabel } from "@/modules/cafes/domain";
import type { Photo } from "@/modules/photos";
import { AppLink } from "@/shared/ui/app-link";
import { Field, Select, TextArea, TextInput } from "@/shared/ui/form";
import { PlusIcon } from "@/shared/ui/icons";
import { formatMxn } from "@/shared/lib/money";
import { Segmented } from "@/shared/ui/segmented";
import { SheetRow } from "@/shared/ui/sheet-row";
import {
  announcementDefaults,
  buildCaption,
  buildSlides,
  EMPTY_TEXTS,
  MAX_PRODUCTS,
  MAX_SPECIAL_DAYS,
  SLIDE_LABEL,
  type PostBrand,
  type PostCafe,
  type PostFormat,
  type PostHappening,
  type PostStyle,
  type PostSubject,
  type PostTexts,
} from "../domain/content";
import { PostColorPicker, PostCopy, PostPreview, ShowToggles, StylePicker, useSiteUrl } from "./post-output";

const TOPICS = [
  { key: "cafe", label: "La cafetería" },
  { key: "horario", label: "Horario especial" },
  { key: "menu", label: "Menú especial" },
  { key: "aviso", label: "Un aviso" },
] as const;

/** Arma las imágenes de Instagram con los datos de la cafetería y las comparte desde el celular. */
export function PostStudio({
  cafe,
  photos,
  happenings,
  today,
  initialTopic = "",
  brand,
}: {
  cafe: PostCafe;
  photos: Pick<Photo, "id" | "url">[];
  happenings: PostHappening[];
  today: string;
  /** Un tema o el id de una promo. */
  initialTopic?: string;
  brand?: PostBrand;
}) {
  const known = TOPICS.some((t) => t.key === initialTopic) || happenings.some((h) => h.id === initialTopic);
  const [topic, setTopic] = useState(known ? initialTopic : "cafe");
  const [format, setFormat] = useState<PostFormat>("post");
  const [style, setStyle] = useState<PostStyle>(topic === "cafe" ? "diario" : "especial");
  const [color, setColor] = useState<CafeColor>(brand?.color ?? DEFAULT_STYLE.color);
  const [texts, setTexts] = useState<PostTexts>(EMPTY_TEXTS);
  const [ownPhoto, setOwnPhoto] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(photos[0]?.url ?? null);
  /** En un anuncio la foto va de fondo, y solo si se pide. */
  const [photoBackground, setPhotoBackground] = useState(false);
  const [hiddenSlides, setHiddenSlides] = useState<string[]>([]);
  const [skippedDates, setSkippedDates] = useState<string[]>([]);
  /** null = lo de temporada. */
  const [products, setProducts] = useState<string[] | null>(null);

  useEffect(() => () => void (ownPhoto && URL.revokeObjectURL(ownPhoto)), [ownPhoto]);

  const days = cafe.specialDays.filter((d) => !skippedDates.includes(d.date)).slice(0, MAX_SPECIAL_DAYS);
  const seasonal = cafe.menu.filter((i) => i.seasonal).slice(0, MAX_PRODUCTS);
  const items = products ? cafe.menu.filter((i) => products.includes(i.id)) : seasonal;
  const happening = happenings.find((h) => h.id === topic);
  const subject: PostSubject = happening
    ? { kind: "promo", happening }
    : topic === "horario"
      ? { kind: "horario", days }
      : topic === "menu"
        ? { kind: "menu", items }
        : { kind: topic === "aviso" ? "aviso" : "cafe" };

  const allSlides = buildSlides(cafe, subject, format, texts);
  const slides = allSlides.filter((s) => !hiddenSlides.includes(s.kind));
  const announcement = subject.kind !== "cafe";
  const missing =
    subject.kind === "horario" && days.length === 0
      ? cafe.specialDays.length
        ? "Marca al menos una fecha para ver el post."
        : "Agrega la fecha y su horario para ver el post. También se actualiza en la ficha."
      : subject.kind === "menu" && items.length === 0 && !texts.products.trim()
        ? "Elige productos o escríbelos para ver el post."
        : subject.kind === "aviso" && !texts.headline.trim()
          ? "Escribe tu aviso para ver el post."
          : null;
  const showsPhoto = announcement ? photoBackground : slides.some((s) => s.kind === "cover" || s.kind === "story");
  const gallery = ownPhoto ? [{ id: "propia", url: ownPhoto }, ...photos] : photos;
  const link = useSiteUrl(`/c/${cafe.slug}`);

  /** Un anuncio arranca con el rótulo completo y la cafetería con el diseño de diario; siempre se puede cambiar. */
  const chooseTopic = (next: string) => {
    setTopic(next);
    setStyle(next === "cafe" ? "diario" : "especial");
    // La frase de una promo no le queda a otra.
    setTexts({ ...texts, hook: "", headline: "", detail: "" });
    setHiddenSlides([]);
  };

  const toggle = (list: string[], key: string) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);

  const field = (key: keyof PostTexts, label: string, placeholder: string, maxLength: number, hint?: string) => (
    <Field label={label} htmlFor={`post-${key}`} hint={hint}>
      <TextInput
        id={`post-${key}`}
        value={texts[key]}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => setTexts({ ...texts, [key]: e.target.value })}
      />
    </Field>
  );
  const defaults = announcement ? announcementDefaults(subject) : null;

  return (
    <>
      {cafe.isPublished ? null : (
        <p className="rounded-2xl bg-clay/25 p-3 text-sm font-bold text-clay-ink">
          Esta cafetería está oculta. Publícala antes de compartir el post, o su enlace no abrirá.
        </p>
      )}

      <Field label="Sobre qué" htmlFor="post-subject">
        <Select id="post-subject" value={topic} onChange={(e) => chooseTopic(e.target.value)}>
          {TOPICS.map((t) => (
            <option key={t.key} value={t.key}>
              {t.label}
            </option>
          ))}
          {happenings.length ? (
            <optgroup label="Promos y eventos">
              {happenings.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.title}
                </option>
              ))}
            </optgroup>
          ) : null}
        </Select>
      </Field>

      {subject.kind === "horario" ? (
        <>
          {cafe.specialDays.length ? (
            <ShowToggles
              label="Fechas"
              options={cafe.specialDays.map((d) => ({ key: d.date, label: `${specialDayLabel(d.date, today)}: ${describeSpecialDay(d)}`, on: days.includes(d) }))}
              onToggle={(date) => {
                const last = days.at(-1);
                // Quedó fuera por el máximo: entra en lugar de la última.
                const full = last && !skippedDates.includes(date) && !days.some((d) => d.date === date);
                setSkippedDates(toggle(skippedDates, full ? last.date : date));
              }}
            />
          ) : null}
          <SheetRow title="Días especiales" summary="Lo que guardes aquí también cambia en la ficha" actionLabel={cafe.specialDays.length ? "Cambiar" : "Agregar"}>
            <SpecialDaysEditor cafeId={cafe.id} initial={cafe.specialDays} hours={cafe.hours} today={today} />
          </SheetRow>
        </>
      ) : null}

      {subject.kind === "menu" ? (
        <>
          {cafe.menu.length ? (
            <fieldset>
              <legend className="mb-1.5 font-semibold text-ink">
                Productos ({items.length} de {MAX_PRODUCTS})
              </legend>
              <ul className="max-h-80 overflow-y-auto rounded-3xl bg-card px-4 py-2 shadow-soft">
                {cafe.menu.map((item) => {
                  const checked = items.includes(item);
                  return (
                    <li key={item.id}>
                      <label className="flex min-h-12 items-center gap-3 has-disabled:opacity-50">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!checked && items.length >= MAX_PRODUCTS}
                          onChange={() => setProducts(toggle(items.map((i) => i.id), item.id))}
                          className="size-5 shrink-0 accent-forest"
                        />
                        <span className="min-w-0 flex-1 font-bold leading-tight">{item.name}</span>
                        {item.priceMxn === null ? null : <span className="text-sm font-extrabold text-clay-deep">{formatMxn(item.priceMxn)}</span>}
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          ) : (
            <p className="text-sm text-forest">
              Esta cafetería no tiene menú capturado.{" "}
              <AppLink href={`/diario/cafeterias/${cafe.id}`} className="font-bold underline">
                Agrégalo en su ficha
              </AppLink>{" "}
              o escribe los productos aquí.
            </p>
          )}
          <Field label="Otros productos" htmlFor="post-products" hint="Uno por renglón, con su precio al final. Solo salen en este post.">
            <TextArea
              id="post-products"
              rows={3}
              maxLength={300}
              value={texts.products}
              placeholder={"Ponche navideño $45\nRosca con café $80"}
              onChange={(e) => setTexts({ ...texts, products: e.target.value })}
            />
          </Field>
        </>
      ) : null}
      {subject.kind === "aviso" ? field("headline", "Tu aviso", "Estrenamos terraza", 80) : null}

      <Segmented
        label="Formato"
        value={format}
        onChange={(v) => v && setFormat(v)}
        options={[
          { value: "post", label: announcement ? "Post" : "Carrusel" },
          { value: "historia", label: "Historia" },
        ]}
      />
      <StylePicker value={style} onChange={setStyle} />
      <PostColorPicker value={color} onChange={setColor} />

      {missing ? (
        <p role="status" className="rounded-2xl bg-leaf p-4 font-bold text-forest">
          {missing}
        </p>
      ) : (
        <PostPreview slides={slides} format={format} style={style} color={color} photoUrl={showsPhoto ? photoUrl : null} slug={cafe.slug} brand={brand} />
      )}

      {allSlides.length > 1 ? (
        <ShowToggles
          label="Imágenes del carrusel"
          options={allSlides.map((s) => ({ key: s.kind, label: SLIDE_LABEL[s.kind], on: slides.includes(s) }))}
          onToggle={(kind) => {
            const next = toggle(hiddenSlides, kind);
            // Siempre queda al menos una.
            if (allSlides.some((s) => !next.includes(s.kind))) setHiddenSlides(next);
          }}
        />
      ) : null}

      {announcement ? (
        <Segmented
          label="Fondo"
          value={photoBackground ? "foto" : "dibujo"}
          onChange={(v) => setPhotoBackground(v === "foto")}
          options={[
            { value: "dibujo", label: "Color" },
            { value: "foto", label: "Foto" },
          ]}
        />
      ) : null}
      {showsPhoto ? (
        <fieldset>
          <legend className="mb-1.5 font-semibold text-ink">Foto</legend>
          <div className="flex gap-2 overflow-x-auto p-1">
            <label className="flex size-16 shrink-0 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-forest text-forest has-focus-visible:outline-2 has-focus-visible:outline-forest">
              <PlusIcon />
              <span className="sr-only">Usar una foto de tu celular</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const url = URL.createObjectURL(file);
                  setOwnPhoto(url);
                  setPhotoUrl(url);
                }}
              />
            </label>
            {gallery.map((p, i) => (
              <button
                key={p.url}
                type="button"
                aria-label={`Usar la foto ${i + 1}`}
                aria-pressed={p.url === photoUrl}
                onClick={() => setPhotoUrl(p.url)}
                className={`size-16 shrink-0 overflow-hidden rounded-xl ${p.url === photoUrl ? "ring-3 ring-forest" : ""}`}
              >
                <img src={p.url} alt="" crossOrigin="anonymous" loading="lazy" className="size-full object-cover" />
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-sm text-forest">
            {photoUrl ? "Una foto de tu celular solo se usa en este post, no se guarda en la ficha." : "Sin foto sale el dibujo. Toca + para usar una de tu celular."}
          </p>
        </fieldset>
      ) : null}

      {defaults ? (
        <>
          {field("hook", "Frase grande", defaults.hook, 24)}
          {subject.kind === "aviso" ? null : field("headline", "Título", defaults.headline || "Navidad", 80)}
          {field("detail", "Renglón final", defaults.detail || "¡Felices fiestas!", 80)}
        </>
      ) : (
        <>
          {field("tagline", "Qué es", "Café + ludoteca", 40)}
          {format === "post" ? (
            <>
              {field("cardNumber", "Número de ficha", "01", 4)}
              {field("idealFor", "Ideal para...", "jugar con amigos", 40, "Si lo dejas vacío, salen sus características.")}
              {field("noteTitle", "Título de tu nota", "Para jugar y platicar", 40)}
              <Field label="Tu nota" htmlFor="post-note" hint="Sin nota, el carrusel sale sin esa imagen.">
                <TextArea
                  id="post-note"
                  value={texts.note}
                  maxLength={280}
                  placeholder="Excelente ambiente, buena música..."
                  onChange={(e) => setTexts({ ...texts, note: e.target.value })}
                />
              </Field>
            </>
          ) : null}
        </>
      )}

      {/* Otro tema empieza con su propio texto sugerido. */}
      {missing ? null : <PostCopy key={topic} format={format} caption={buildCaption(cafe, subject, texts, link)} link={link} />}
    </>
  );
}
