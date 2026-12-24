"use client";

/* eslint-disable @next/next/no-img-element -- vistas previas locales (blob:), next/image no aplica */
import { useState } from "react";
import type { Photo } from "@/modules/photos";
import { Field, Select, TextArea, TextInput } from "@/shared/ui/form";
import { Segmented } from "@/shared/ui/segmented";
import {
  buildCaption,
  buildSlides,
  EMPTY_TEXTS,
  type PostBrand,
  type PostCafe,
  type PostFormat,
  type PostHappening,
  type PostStyle,
  type PostTexts,
} from "../domain/content";
import { PostCopy, PostPreview, StylePicker, useSiteUrl } from "./post-output";

/** Arma las imágenes de Instagram con los datos de la cafetería y las comparte desde el celular. */
export function PostStudio({
  cafe,
  photos,
  happenings,
  initialHappeningId = "",
  brand,
}: {
  cafe: PostCafe;
  photos: Pick<Photo, "id" | "url">[];
  happenings: PostHappening[];
  initialHappeningId?: string;
  brand?: PostBrand;
}) {
  const [happeningId, setHappeningId] = useState(happenings.some((h) => h.id === initialHappeningId) ? initialHappeningId : "");
  const [format, setFormat] = useState<PostFormat>("post");
  const [style, setStyle] = useState<PostStyle>(happeningId ? "especial" : "diario");
  const [photoUrl, setPhotoUrl] = useState<string | null>(photos[0]?.url ?? null);
  const [texts, setTexts] = useState<PostTexts>(EMPTY_TEXTS);

  const happening = happenings.find((h) => h.id === happeningId) ?? null;
  const slides = buildSlides(cafe, happening, format, texts);
  const showsPhoto = slides.some((s) => s.kind === "cover" || s.kind === "story");
  const link = useSiteUrl(`/c/${cafe.slug}`);
  const caption = buildCaption(cafe, happening, texts, link);

  /** Una promo arranca con el rótulo completo y la cafetería con el diseño de diario; siempre se puede cambiar. */
  const chooseSubject = (id: string) => {
    setHappeningId(id);
    setStyle(id ? "especial" : "diario");
  };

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

  return (
    <>
      {cafe.isPublished ? null : (
        <p className="rounded-2xl bg-clay/25 p-3 text-sm font-bold text-clay-ink">
          Esta cafetería está oculta. Publícala antes de compartir el post, o su enlace no abrirá.
        </p>
      )}

      {happenings.length ? (
        <Field label="Sobre qué" htmlFor="post-subject">
          <Select id="post-subject" value={happeningId} onChange={(e) => chooseSubject(e.target.value)}>
            <option value="">La cafetería</option>
            {happenings.map((h) => (
              <option key={h.id} value={h.id}>
                {h.title}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}

      <Segmented
        label="Formato"
        value={format}
        onChange={(v) => v && setFormat(v)}
        options={[
          { value: "post", label: happening ? "Post" : "Carrusel" },
          { value: "historia", label: "Historia" },
        ]}
      />
      <StylePicker value={style} onChange={setStyle} />

      <PostPreview slides={slides} format={format} style={style} photoUrl={showsPhoto ? photoUrl : null} slug={cafe.slug} brand={brand} />

      {showsPhoto && photos.length > 1 ? (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 font-semibold text-ink">Foto</legend>
          <div className="flex gap-2 overflow-x-auto p-1">
            {photos.map((p, i) => (
              <button
                key={p.id}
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
        </fieldset>
      ) : null}
      {showsPhoto && photos.length === 0 ? (
        <p className="text-sm text-forest">Sin fotos por ahora: sale una taza en su lugar. Agrega una foto en la ficha para que luzca más.</p>
      ) : null}

      {happening ? (
        field("hook", "Frase grande", happening.kind.hook, 24)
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

      <PostCopy format={format} caption={caption} link={link} />
    </>
  );
}
