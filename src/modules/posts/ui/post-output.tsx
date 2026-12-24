"use client";

/* eslint-disable @next/next/no-img-element -- vistas previas locales (blob:), next/image no aplica */
import { useSyncExternalStore } from "react";
import { Button, StatusMessage } from "@/shared/ui/form";
import { DownloadIcon, ShareIcon } from "@/shared/ui/icons";
import { Segmented } from "@/shared/ui/segmented";
import { useNotify } from "@/shared/ui/toast";
import { FORMAT_SIZE, type PostBrand, type PostFormat, type PostStyle, type Slide } from "../domain/content";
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
export function PostPreview(props: { slides: Slide[]; format: PostFormat; style: PostStyle; photoUrl: string | null; slug: string; brand?: PostBrand }) {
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

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(story ? link : caption);
      notify(story ? "Enlace copiado" : "Texto copiado");
    } catch {
      notify("No se pudo copiar");
    }
  };

  return (
    <section className="flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft">
      <h3 className="font-extrabold">{story ? "Enlace para el sticker" : "Texto del post"}</h3>
      <p className="whitespace-pre-line break-words text-sm">{story ? link : caption}</p>
      {story ? <p className="text-sm text-forest">En Instagram agrega el sticker de enlace y ponlo en el espacio debajo de la flecha.</p> : null}
      <Button variant="secondary" onClick={copy}>
        {story ? "Copiar enlace" : "Copiar texto"}
      </Button>
    </section>
  );
}
