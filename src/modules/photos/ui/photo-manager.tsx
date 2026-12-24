"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import { createClient } from "@/shared/lib/supabase/client";
import { Button, StatusMessage } from "@/shared/ui/form";
import { PlusIcon } from "@/shared/ui/icons";
import { photosChanged } from "../actions/photo-actions";
import { SupabasePhotoRepository } from "../data/photo-repository";
import type { Photo, PhotoOwnerType } from "../domain/photo";
import { resizeImage } from "./resize-image";

/** Sube fotos comprimidas en el celular y las muestra en cuadrícula. */
export function PhotoManager({
  ownerType,
  ownerId,
  photos,
  max = Infinity,
}: {
  ownerType: PhotoOwnerType;
  ownerId: string;
  photos: Photo[];
  /** Cuántas fotos caben en total. */
  max?: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const repo = () => new SupabasePhotoRepository(createClient());

  /** Las fotos de una visita son privadas: no cambian el directorio. */
  function notifyDirectory() {
    if (ownerType !== "visit") void photosChanged().catch(() => undefined);
  }

  async function onFiles(event: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(event.target.files ?? []);
    const files = chosen.slice(0, max - photos.length);
    event.target.value = "";
    setError(files.length < chosen.length ? `Solo caben ${max} fotos: se suben las primeras ${files.length}.` : null);
    try {
      for (const [i, file] of files.entries()) {
        setBusy(`Subiendo ${i + 1} de ${files.length}...`);
        await repo().upload(ownerType, ownerId, await resizeImage(file));
      }
      notifyDirectory();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo subir la foto");
    } finally {
      setBusy(null);
    }
  }

  async function act(label: string, task: () => Promise<void>) {
    setBusy(label);
    setError(null);
    try {
      await task();
      notifyDirectory();
      setSelectedId(null);
      setConfirming(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo completar");
    } finally {
      setBusy(null);
    }
  }

  const selected = photos.find((p) => p.id === selectedId) ?? null;

  return (
    <div className="flex flex-col gap-3">
      <ul className="grid grid-cols-4 gap-2">
        {photos.map((p, i) => (
          <li key={p.id} className="relative">
            <button
              type="button"
              aria-pressed={selectedId === p.id}
              aria-label={`${i === 0 ? "Portada" : `Foto ${i + 1}`}: ver opciones`}
              onClick={() => {
                setSelectedId(selectedId === p.id ? null : p.id);
                setConfirming(false);
              }}
              className={`block w-full overflow-hidden rounded-2xl ${selectedId === p.id ? "ring-3 ring-forest ring-offset-2 ring-offset-card" : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- ya viene comprimida y servida por Supabase */}
              <img src={p.url} alt="" className="aspect-square w-full object-cover" />
            </button>
            {i === 0 ? (
              <span className="pointer-events-none absolute bottom-1 left-1 rounded-full bg-card px-2 py-0.5 text-[11px] font-extrabold">Portada</span>
            ) : null}
          </li>
        ))}
        {photos.length < max ? (
          <li>
            <label className="flex aspect-square w-full cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed border-forest text-forest has-focus-visible:outline-2 has-focus-visible:outline-forest">
              <PlusIcon size={26} />
              <span className="sr-only">Agregar fotos</span>
              <input type="file" accept="image/*" multiple className="sr-only" onChange={onFiles} disabled={busy !== null} />
            </label>
          </li>
        ) : null}
      </ul>

      {selected ? (
        <div className="flex flex-wrap gap-2">
          {photos[0]?.id !== selected.id ? (
            <Button
              variant="secondary"
              className="flex-1"
              disabled={busy !== null}
              onClick={() => act("Cambiando portada...", () => repo().makeCover(selected))}
            >
              Hacer portada
            </Button>
          ) : null}
          {confirming ? (
            <Button variant="danger" className="flex-1" disabled={busy !== null} onClick={() => act("Borrando...", () => repo().remove(selected))}>
              Sí, borrarla
            </Button>
          ) : (
            <Button variant="ghost" className="flex-1" disabled={busy !== null} onClick={() => setConfirming(true)}>
              Borrar
            </Button>
          )}
        </div>
      ) : null}

      <p className="text-sm text-forest">
        {busy ?? (photos.length ? "Toca una foto para hacerla portada o borrarla." : "La primera que subas será la portada.")}
      </p>
      {error ? <StatusMessage ok={false}>{error}</StatusMessage> : null}
    </div>
  );
}
