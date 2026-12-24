"use client";

/* eslint-disable @next/next/no-img-element -- vistas previas locales (blob:), next/image no aplica */
import { useState } from "react";
import type { Photo } from "@/modules/photos";
import { Button, Field, Select, StatusMessage, TextArea, TextInput } from "@/shared/ui/form";
import { DownloadIcon, ShareIcon } from "@/shared/ui/icons";
import { Segmented } from "@/shared/ui/segmented";
import { useNotify } from "@/shared/ui/toast";
import {
  buildCaption,
  buildSlides,
  DEFAULT_HOOK,
  EMPTY_TEXTS,
  FORMAT_SIZE,
  type PostCafe,
  type PostFormat,
  type PostHappening,
  type PostStyle,
  type PostTexts,
} from "../domain/content";
import { usePostImages } from "./use-post-images";

/** Arma las imágenes de Instagram con los datos de la cafetería y las comparte desde el celular. */
export function PostStudio({ cafe, photos, happenings }: { cafe: PostCafe; photos: Pick<Photo, "id" | "url">[]; happenings: PostHappening[] }) {
  const notify = useNotify();
  const [happeningId, setHappeningId] = useState("");
  const [format, setFormat] = useState<PostFormat>("post");
  const [style, setStyle] = useState<PostStyle>("diario");
  const [photoUrl, setPhotoUrl] = useState<string | null>(photos[0]?.url ?? null);
  const [texts, setTexts] = useState<PostTexts>(EMPTY_TEXTS);

  const happening = happenings.find((h) => h.id === happeningId) ?? null;
  const slides = buildSlides(cafe, happening, format, texts);
  const showsPhoto = slides.some((s) => s.kind === "cover" || s.kind === "story");
  const { images, error, pending } = usePostImages({ slides, format, style, photoUrl: showsPhoto ? photoUrl : null, slug: cafe.slug });
  const files = images.map((i) => i.file);
  const link = new URL(`/c/${cafe.slug}`, window.location.origin).href;
  const caption = buildCaption(cafe, happening, texts, link);
  const canShare = files.length > 0 && typeof navigator.canShare === "function" && navigator.canShare({ files });

  /** Una promo arranca con el rótulo completo y la cafetería con el diseño de diario; siempre se puede cambiar. */
  const chooseSubject = (id: string) => {
    setHappeningId(id);
    setStyle(id ? "especial" : "diario");
  };

  const copy = async (value: string, done: string) => {
    try {
      await navigator.clipboard.writeText(value);
      notify(done);
    } catch {
      notify("No se pudo copiar");
    }
  };

  const share = async () => {
    try {
      await navigator.share({ files });
    } catch (e) {
      // Cerrar el menú de compartir también llega aquí, y no es un problema.
      if (!(e instanceof DOMException && e.name === "AbortError")) notify("No se pudo compartir. Descárgalas");
    }
  };

  const download = () => {
    for (const { url, file } of images) {
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
    }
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

  const { width, height } = FORMAT_SIZE[format];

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
      <Segmented
        label="Diseño"
        value={style}
        onChange={(v) => v && setStyle(v)}
        options={[
          { value: "diario", label: "Día a día" },
          { value: "especial", label: "Ocasión especial" },
        ]}
      />

      <div aria-busy={pending} className="-mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-2">
        {images.length ? (
          images.map((image) => (
            <figure key={image.url} className="flex shrink-0 snap-start flex-col gap-1.5">
              <img
                src={image.url}
                alt={`Vista previa: ${image.label}`}
                style={{ aspectRatio: `${width} / ${height}` }}
                className={`h-80 rounded-2xl shadow-soft transition-opacity ${pending ? "opacity-60" : ""}`}
              />
              <figcaption className="text-center text-sm font-bold text-forest">{image.label}</figcaption>
            </figure>
          ))
        ) : error ? null : (
          <div className="h-80 w-64 shrink-0 animate-pulse rounded-2xl bg-leaf motion-reduce:animate-none" />
        )}
      </div>
      {error ? <StatusMessage ok={false}>{error}</StatusMessage> : null}

      <div className="flex gap-2">
        {canShare ? (
          <Button onClick={share} disabled={pending} className="flex flex-1 items-center justify-center gap-2">
            <ShareIcon size={20} /> Compartir
          </Button>
        ) : null}
        <Button
          variant={canShare ? "secondary" : "primary"}
          onClick={download}
          disabled={pending || !images.length}
          className="flex flex-1 items-center justify-center gap-2"
        >
          <DownloadIcon size={20} /> Descargar
        </Button>
      </div>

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
        field("hook", "Frase grande", DEFAULT_HOOK[happening.kind], 24)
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

      {format === "historia" ? (
        <section className="flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft">
          <h3 className="font-extrabold">Enlace para el sticker</h3>
          <p className="break-all text-sm">{link}</p>
          <p className="text-sm text-forest">En Instagram agrega el sticker de enlace y ponlo en el espacio debajo de la flecha.</p>
          <Button variant="secondary" onClick={() => copy(link, "Enlace copiado")}>
            Copiar enlace
          </Button>
        </section>
      ) : (
        <section className="flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft">
          <h3 className="font-extrabold">Texto del post</h3>
          <p className="whitespace-pre-line break-words text-sm">{caption}</p>
          <Button variant="secondary" onClick={() => copy(caption, "Texto copiado")}>
            Copiar texto
          </Button>
        </section>
      )}
    </>
  );
}
