"use client";

/* eslint-disable @next/next/no-img-element -- vistas previas locales (blob:), next/image no aplica */
import { useState, useSyncExternalStore } from "react";
import { ColorPicker } from "@/modules/cafe-style";
import type { CafeColor } from "@/modules/cafe-style/domain";
import { Button, StatusMessage, TextArea } from "@/shared/ui/form";
import { DownloadIcon, ShareIcon } from "@/shared/ui/icons";
import { Segmented } from "@/shared/ui/segmented";
import { useNotify } from "@/shared/ui/toast";
import { FORMAT_SIZE, type PostFormat, type PostStyle } from "../domain/content";
import type { PostDesign } from "./draw/render";
import { usePostImages } from "./use-post-images";

const noSubscription = () => () => undefined;

/** Dirección completa de una página del sitio. En el servidor sale sin dominio, que solo se sabe en el navegador. */
export const useSiteUrl = (path: string) =>
  useSyncExternalStore(
    noSubscription,
    () => new URL(path, window.location.origin).href,
    () => path,
  );

export function StylePicker({ value, onChange }: { value: PostStyle; onChange: (style: PostStyle) => void }) {
  return (
    <Segmented
      label="Diseño"
      value={value}
      onChange={(v) => v && onChange(v)}
      options={[
        { value: "diario", label: "Día a día" },
        { value: "especial", label: "Ocasión especial" },
      ]}
    />
  );
}

/** Cerrado de entrada: el color normal le va bien a casi todo y la vista previa queda más cerca. */
export function PostColorPicker({ value, onChange }: { value: CafeColor; onChange: (color: CafeColor) => void }) {
  return (
    <details className="rounded-3xl bg-card px-4 shadow-soft">
      <summary className="flex min-h-12 cursor-pointer items-center gap-3 font-semibold">
        <span className="flex-1">Color</span>
        <span aria-hidden data-cafe-color={value} className="size-7 rounded-full bg-forest" />
      </summary>
      <fieldset className="pb-4">
        <legend className="sr-only">Color</legend>
        <ColorPicker value={value} onChange={onChange} />
      </fieldset>
    </details>
  );
}

/** Casillas en fila para prender y apagar partes del post. */
export function ShowToggles({ label, options, onToggle }: { label: string; options: { key: string; label: string; on: boolean }[]; onToggle: (key: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold text-ink">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.key}
            className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-bold has-focus-visible:outline-2 has-focus-visible:outline-forest ${o.on ? "bg-leaf text-ink" : "bg-card text-forest"}`}
          >
            <input type="checkbox" checked={o.on} onChange={() => onToggle(o.key)} className="size-5 accent-forest" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Compartir (si el celular puede) y descargar imágenes ya creadas. */
export function ImageActions({ images, disabled }: { images: { url: string; file: File }[]; disabled: boolean }) {
  const notify = useNotify();
  const files = images.map((i) => i.file);
  const canShare = files.length > 0 && typeof navigator.canShare === "function" && navigator.canShare({ files });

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

  return (
    <div className="flex gap-2">
      {canShare ? (
        <Button onClick={share} disabled={disabled} className="flex flex-1 items-center justify-center gap-2">
          <ShareIcon size={20} /> Compartir
        </Button>
      ) : null}
      <Button
        variant={canShare ? "secondary" : "primary"}
        onClick={download}
        disabled={disabled || !images.length}
        className="flex flex-1 items-center justify-center gap-2"
      >
        <DownloadIcon size={20} /> Descargar
      </Button>
    </div>
  );
}

/** Las imágenes terminadas, con sus botones de compartir y descargar. */
export function PostPreview(props: PostDesign) {
  const { images, error, pending } = usePostImages(props);
  const { width, height } = FORMAT_SIZE[props.format];

  return (
    <>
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

      <ImageActions images={images} disabled={pending} />
    </>
  );
}

/** Lo que se pega en Instagram: el texto del post o el enlace del sticker en una historia. */
export function PostCopy({ format, caption, link }: { format: PostFormat; caption: string; link: string }) {
  const notify = useNotify();
  const story = format === "historia";
  /** null = el que se arma solo, que sigue cambiando con los datos. */
  const [draft, setDraft] = useState<string | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(story ? link : (draft ?? caption));
      notify(story ? "Enlace copiado" : "Texto copiado");
    } catch {
      notify("No se pudo copiar");
    }
  };

  return (
    <section className="flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft">
      <h3 className="font-extrabold">{story ? "Enlace para el sticker" : "Texto del post"}</h3>
      {story ? (
        <p className="break-words text-sm">{link}</p>
      ) : (
        <TextArea aria-label="Texto del post" rows={9} value={draft ?? caption} onChange={(e) => setDraft(e.target.value)} />
      )}
      {!story && draft !== null ? (
        <Button variant="ghost" className="self-start px-0" onClick={() => setDraft(null)}>
          Volver al texto sugerido
        </Button>
      ) : null}
      {story ? <p className="text-sm text-forest">En Instagram agrega el sticker de enlace y ponlo en el espacio debajo de la flecha.</p> : null}
      <Button variant="secondary" onClick={copy}>
        {story ? "Copiar enlace" : "Copiar texto"}
      </Button>
    </section>
  );
}
