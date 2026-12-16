"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import { createClient } from "@/shared/lib/supabase/client";
import { Button, StatusMessage } from "@/shared/ui/form";
import { photosChanged } from "../actions/photo-actions";
import { SupabasePhotoRepository } from "../data/photo-repository";
import type { Photo, PhotoOwnerType } from "../domain/photo";
import { resizeImage } from "./resize-image";

/** Sube fotos comprimidas en el celular y las muestra en cuadrícula. */
export function PhotoManager({
  ownerType,
  ownerId,
  photos,
}: {
  ownerType: PhotoOwnerType;
  ownerId: string;
  photos: Photo[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const repo = () => new SupabasePhotoRepository(createClient());

  async function onFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    setError(null);
    try {
      for (const [i, file] of files.entries()) {
        setBusy(`Subiendo ${i + 1} de ${files.length}...`);
        await repo().upload(ownerType, ownerId, await resizeImage(file));
      }
      void photosChanged().catch(() => undefined);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo subir la foto");
    } finally {
      setBusy(null);
    }
  }

  async function onRemove(photo: Photo) {
    if (!window.confirm("¿Borrar esta foto?")) return;
    setBusy("Borrando...");
    setError(null);
    try {
      await repo().remove(photo);
      void photosChanged().catch(() => undefined);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo borrar la foto");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {photos.length > 0 ? (
        <ul className="grid grid-cols-3 gap-2">
          {photos.map((p) => (
            <li key={p.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- ya viene comprimida y servida por Supabase */}
              <img src={p.url} alt={p.caption ?? "Foto de la cafetería"} className="aspect-square w-full rounded-lg object-cover" />
              <Button
                variant="danger"
                aria-label="Borrar foto"
                className="absolute right-1 top-1 min-h-8 bg-white/90 px-2 text-sm"
                onClick={() => onRemove(p)}
                disabled={busy !== null}
              >
                ✕
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-coffee">Todavía no hay fotos.</p>
      )}
      <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-dashed border-coffee font-semibold text-coffee">
        {busy ?? "+ Agregar fotos"}
        <input type="file" accept="image/*" multiple className="sr-only" onChange={onFiles} disabled={busy !== null} />
      </label>
      <p className="text-sm text-coffee/80">Se reducen a 1600 px y menos de 1 MB antes de subir.</p>
      {error ? <StatusMessage ok={false}>{error}</StatusMessage> : null}
    </div>
  );
}
