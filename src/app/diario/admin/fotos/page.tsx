import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PhotoReview } from "@/modules/photos";
import { getPhotoRepository } from "@/modules/photos/server";
import { isAdmin } from "@/shared/lib/actions";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";
import { ToastProvider } from "@/shared/ui/toast";
import { SkeletonList } from "@/shared/ui/skeleton";

export const metadata: Metadata = { title: "Fotos compartidas" };

export default function SharedPhotosPage() {
  return (
    <ToastProvider>
      <PageShell title="Fotos compartidas" back={{ href: "/diario/admin", label: "Administración" }}>
        <Suspense fallback={<SkeletonList label="Cargando fotos..." itemClassName="h-64" count={2} />}>
          <SharedPhotos />
        </Suspense>
      </PageShell>
    </ToastProvider>
  );
}

async function SharedPhotos() {
  const { data, error } = await loadOrError(async () => ((await isAdmin()) ? (await getPhotoRepository()).listShared() : null));
  if (error !== null) return <LoadError message={error} />;
  if (!data) redirect("/diario");
  return <PhotoReview photos={data} />;
}
