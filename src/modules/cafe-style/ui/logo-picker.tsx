"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { encodeCanvas } from "@/modules/photos";
import { StatusMessage } from "@/shared/ui/form";
import { Segmented } from "@/shared/ui/segmented";
import type { CafeSeal } from "../domain/style";
import { LOGO_SIDE, placeLogo, suggestLogoFit, type LogoFit } from "../domain/logo";
import { CafeBadge } from "./cafe-badge";

/** Lo que pasará con el logotipo al guardar. */
export type LogoChange = { type: "keep" } | { type: "remove" } | { type: "replace"; blob: Blob; previewUrl: string };

const FITS: readonly { value: LogoFit; label: string }[] = [
  { value: "fill", label: "Llenar círculo" },
  { value: "fit", label: "Completo" },
];

/** Cuadro de 512 px con fondo blanco: así un PNG transparente se ve igual en cualquier color de ficha. */
async function renderLogo(source: ImageBitmap, fit: LogoFit): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = LOGO_SIDE;
  canvas.height = LOGO_SIDE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo procesar la imagen");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, LOGO_SIDE, LOGO_SIDE);
  context.imageSmoothingQuality = "high";
  const p = placeLogo(source.width, source.height, fit);
  context.drawImage(source, p.x, p.y, p.width, p.height);
  return encodeCanvas(canvas);
}

/** Elegir, acomodar o quitar el logotipo. Nada se sube hasta guardar el estilo. */
export function LogoPicker({
  currentUrl,
  seal,
  name,
  change,
  onChange,
  disabled,
}: {
  currentUrl: string | null;
  seal: CafeSeal;
  name: string;
  change: LogoChange;
  onChange: (change: LogoChange) => void;
  disabled: boolean;
}) {
  const [source, setSource] = useState<{ image: ImageBitmap; fit: LogoFit } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const previewUrl = change.type === "replace" ? change.previewUrl : null;
  const shownUrl = previewUrl ?? (change.type === "keep" ? currentUrl : null);

  // Libera la vista previa anterior al cambiarla o al cerrar.
  useEffect(() => () => void (previewUrl && URL.revokeObjectURL(previewUrl)), [previewUrl]);

  async function apply(image: ImageBitmap, fit: LogoFit) {
    const blob = await renderLogo(image, fit);
    setSource({ image, fit });
    onChange({ type: "replace", blob, previewUrl: URL.createObjectURL(blob) });
  }

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError(null);
    try {
      const image = await createImageBitmap(file, { imageOrientation: "from-image" });
      await apply(image, suggestLogoFit(image.width, image.height));
    } catch {
      setError("No se pudo abrir esa imagen. Prueba con un PNG o JPG.");
    }
  }

  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2.5 font-serif text-xl font-semibold">Logotipo</legend>
      <div className="flex items-center gap-4">
        <CafeBadge logoUrl={shownUrl} seal={seal} name={name} className="size-20" />
        <div className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-1">
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-2xl border border-forest px-4 font-semibold text-forest has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest">
            {shownUrl ? "Cambiar" : "Subir logotipo"}
            <input type="file" accept="image/*" className="sr-only" onChange={onFile} />
          </label>
          {shownUrl ? (
            <button
              type="button"
              className="min-h-11 text-sm font-extrabold text-forest underline"
              onClick={() => {
                setSource(null);
                onChange(currentUrl ? { type: "remove" } : { type: "keep" });
              }}
            >
              Quitar
            </button>
          ) : null}
        </div>
      </div>
      {source && previewUrl ? (
        <div className="mt-3">
          <Segmented
            label="¿Cómo se acomoda?"
            size="sm"
            options={FITS}
            value={source.fit}
            onChange={(fit) => {
              if (fit) void apply(source.image, fit).catch(() => setError("No se pudo acomodar la imagen."));
            }}
          />
        </div>
      ) : (
        <p className="mt-2 text-sm text-forest">Es su foto de perfil, aparte de la portada. Sin logotipo sale el sello.</p>
      )}
      {error ? <StatusMessage ok={false}>{error}</StatusMessage> : null}
    </fieldset>
  );
}
