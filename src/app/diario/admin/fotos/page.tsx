import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MovePhotos, PhotoReview } from "@/modules/photos";
import { getPhotoRepository } from "@/modules/photos/server";
import { isAdmin } from "@/shared/lib/actions";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";
import { ToastProvider } from "@/shared/ui/toast";

export const metadata: Metadata = { title: "Fotos compartidas" };

export default function SharedPhotosPage() {
  return (
    <ToastProvider>
      <PageShell title="Fotos compartidas" back={{ href: "/diario/admin", label: "Administración" }}>
        <Suspense fallback={<p className="text-forest">Cargando fotos...</p>}>
          <SharedPhotos />
        </Suspense>
      </PageShell>
    </ToastProvider>
  );
}

async function SharedPhotos() {
  const { data, error } = await loadOrError(async () => {
    if (!(await isAdmin())) return null;
    const photos = await getPhotoRepository();
    return Promise.all([photos.listShared(), photos.countToMove()]);
  });
  if (error !== null) return <LoadError message={error} />;
  if (!data) redirect("/diario");
  const [shared, toMove] = data;
  return (
    <>
      {toMove > 0 ? <MovePhotos count={toMove} /> : null}
      <PhotoReview photos={shared} />
    </>
  );
}
