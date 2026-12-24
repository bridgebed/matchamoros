"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import { createClient } from "@/shared/lib/supabase/client";
import { Button, StatusMessage } from "@/shared/ui/form";
import { PlusIcon } from "@/shared/ui/icons";
import { photosChanged } from "../actions/photo-actions";
import { SupabasePhotoRepository } from "../data/photo-repository";
import type { Photo, PhotoOwnerType, PhotoShare } from "../domain/photo";
import { resizeImage } from "./resize-image";

const SHARE_BADGES: Partial<Record<PhotoShare, string>> = { proposed: "En revisión", published: "En la ficha" };

/** Sube fotos comprimidas en el celular y las muestra en cuadrícula. */
export function PhotoManager({
  ownerType,
  ownerId,
  photos,
  max = Infinity,
  share,
}: {
  ownerType: PhotoOwnerType;
  ownerId: string;
  photos: Photo[];
  /** Cuántas fotos caben en total. */
  max?: number;
  /** En una visita: permite ofrecer la foto para la ficha, o publicarla directo si `canPublish`. */
  share?: { cafeName: string; canPublish: boolean };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const repo = () => new SupabasePhotoRepository(createClient());

  /** Las fotos de una visita no cambian el directorio, salvo las publicadas en la ficha. */
  function notifyDirectory(published = false) {
    if (ownerType !== "visit" || published) void photosChanged().catch(() => undefined);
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

  async function act(label: string, task: () => Promise<void>, published = false) {
    setBusy(label);
    setError(null);
    try {
      await task();
      notifyDirectory(published);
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
            {share && SHARE_BADGES[p.share] ? (
              <span className="pointer-events-none absolute right-1 top-1 rounded-full bg-forest px-2 py-0.5 text-[11px] font-extrabold text-paper">
                {SHARE_BADGES[p.share]}
              </span>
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
            <Button variant="danger" className="flex-1" disabled={busy !== null} onClick={() => act("Borrando...", () => repo().remove(selected), selected.share === "published")}>
              Sí, borrarla
            </Button>
          ) : (
            <Button variant="ghost" className="flex-1" disabled={busy !== null} onClick={() => setConfirming(true)}>
              Borrar
            </Button>
          )}
        </div>
      ) : null}

      {selected && share ? (
        <ShareOptions
          photo={selected}
          cafeName={share.cafeName}
          canPublish={share.canPublish}
          disabled={busy !== null}
          onShare={(next) =>
            act(
              next === "private" ? "Dejando de compartir..." : "Compartiendo...",
              () => repo().setShare(selected.id, next),
              next === "published" || selected.share === "published",
            )
          }
        />
      ) : null}

      <p className="text-sm text-forest">
        {busy ?? (photos.length ? share
            ? "Toca una foto para compartirla, hacerla portada o borrarla. Las que no compartes solo las ves tú."
            : "Toca una foto para hacerla portada o borrarla." : "La primera que subas será la portada.")}
      </p>
      {error ? <StatusMessage ok={false}>{error}</StatusMessage> : null}
    </div>
  );
}

/** Compartir una foto de la visita con la ficha pública, o dejar de hacerlo. */
function ShareOptions({
  photo,
  cafeName,
  canPublish,
  disabled,
  onShare,
}: {
  photo: Photo;
  cafeName: string;
  canPublish: boolean;
  disabled: boolean;
  onShare: (share: Exclude<PhotoShare, "declined">) => void;
}) {
  if (photo.share === "declined" && !canPublish) {
    return <p className="rounded-2xl bg-paper p-3 text-sm">Esta foto no se publicó en la ficha. Sigue guardada en tu diario, solo para ti.</p>;
  }
  const shared = photo.share === "proposed" || photo.share === "published";
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-paper p-3">
      <p className="text-sm">
        {photo.share === "published"
          ? `Cualquiera la ve en la ficha de ${cafeName}.`
          : photo.share === "proposed"
            ? `La ofreciste para la ficha de ${cafeName}. Falta que la revisen.`
            : canPublish
              ? `Cualquiera podrá verla en la ficha de ${cafeName}.`
              : `Si la aprueban, cualquiera podrá verla en la ficha de ${cafeName}. Puedes dejar de compartirla cuando quieras.`}
      </p>
      <Button
        variant={shared ? "secondary" : "primary"}
        disabled={disabled}
        onClick={() => onShare(shared ? "private" : canPublish ? "published" : "proposed")}
      >
        {shared ? "Dejar de compartir" : canPublish ? "Publicar en la ficha" : "Compartir para la ficha"}
      </Button>
    </div>
  );
}
