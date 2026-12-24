"use client";

import { Button, StatusMessage } from "@/shared/ui/form";
import { Card } from "@/shared/ui/page-shell";
import { ShowMoreList } from "@/shared/ui/show-more-list";
import { useNotify } from "@/shared/ui/toast";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { reviewPhoto } from "../actions/photo-actions";
import type { SharedPhoto } from "../domain/photo";

/** Fotos que los usuarios compartieron: por revisar y ya publicadas en las fichas. */
export function PhotoReview({ photos }: { photos: SharedPhoto[] }) {
  const waiting = photos.filter((p) => !p.published);
  const published = photos.filter((p) => p.published);
  const items = (list: SharedPhoto[]) => list.map((p) => ({ key: p.id, node: <ReviewCard photo={p} /> }));
  return (
    <>
      <section aria-labelledby="por-revisar" className="flex flex-col gap-2">
        <h2 id="por-revisar" className="font-serif text-xl font-semibold">
          Por revisar ({waiting.length})
        </h2>
        {waiting.length === 0 ? <Card>No hay fotos por revisar.</Card> : <ShowMoreList step={10} items={items(waiting)} />}
      </section>
      {published.length > 0 ? (
        <section aria-labelledby="publicadas" className="flex flex-col gap-2">
          <h2 id="publicadas" className="mt-2 font-serif text-xl font-semibold">
            En las fichas ({published.length})
          </h2>
          <ShowMoreList step={10} items={items(published)} />
        </section>
      ) : null}
    </>
  );
}

function ReviewCard({ photo }: { photo: SharedPhoto }) {
  const { pending, result, run } = useActionFeedback();
  const notify = useNotify();
  const review = (publish: boolean, message: string) => run(() => reviewPhoto(photo.id, publish), () => notify(message));
  return (
    <article className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
      {/* eslint-disable-next-line @next/next/no-img-element -- ya viene comprimida y servida por Supabase */}
      <img
        src={photo.url}
        alt={`Foto para ${photo.cafeName}`}
        loading="lazy"
        className={`w-full rounded-2xl bg-leaf ${photo.published ? "h-32 object-cover" : "max-h-96 min-h-32 object-contain"}`}
      />
      <div>
        <h3 className="font-extrabold">{photo.cafeName}</h3>
        {photo.authorName ? <p className="text-sm text-forest">La compartió {photo.authorName}</p> : null}
      </div>
      {photo.published ? (
        <Button variant="secondary" disabled={pending} onClick={() => review(false, "Ya no está en la ficha")}>
          Quitar de la ficha
        </Button>
      ) : (
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" disabled={pending} onClick={() => review(false, "No se publicó")}>
            No publicar
          </Button>
          <Button className="flex-1" disabled={pending} onClick={() => review(true, "Publicada en la ficha")}>
            Publicar
          </Button>
        </div>
      )}
      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
    </article>
  );
}
