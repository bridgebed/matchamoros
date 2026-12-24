import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { getCafeRepository } from "@/modules/cafes/server";
import { DeleteVisitButton, VisitDetail, VisitForm } from "@/modules/journal";
import { getVisitRepository } from "@/modules/journal/server";
import { getMenuRepository } from "@/modules/menu/server";
import { PhotoManager } from "@/modules/photos";
import { MAX_VISIT_PHOTOS } from "@/modules/photos/domain";
import { getPhotoRepository } from "@/modules/photos/server";
import { isAdmin } from "@/shared/lib/actions";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { toLocalInputValue } from "@/shared/lib/datetime";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Visita" };

export default function VisitPage({ params }: PageProps<"/diario/visitas/[id]">) {
  return (
    <PageShell title="Mi visita" back={{ href: "/diario", label: "Mi diario" }}>
      <Suspense fallback={<p className="text-forest">Abriendo la página...</p>}>
        <VisitView params={params} />
      </Suspense>
    </PageShell>
  );
}

async function VisitView({ params }: Pick<PageProps<"/diario/visitas/[id]">, "params">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const result = await loadOrError(async () => {
    const visits = await getVisitRepository();
    const visit = await visits.getById(id);
    if (!visit) return null;
    const [cafes, menu, photos] = await Promise.all([getCafeRepository(), getMenuRepository(), getPhotoRepository()]);
    const [dimensions, moods, cafeList, menuItems, visitPhotos, admin] = await Promise.all([
      visits.listRatingDimensions(),
      visits.listMoods(),
      cafes.listForAdmin(),
      menu.listByCafe(visit.cafeId),
      photos.listForOwner("visit", visit.id),
      isAdmin(),
    ]);
    return { visit, dimensions, moods, cafeList, menuItems, visitPhotos, admin };
  });
  if (result.error !== null) return <LoadError message={result.error} />;
  if (!result.data) notFound();
  const { visit, dimensions, moods, cafeList, menuItems, visitPhotos, admin } = result.data;
  // Quien no administra solo recibe las cafeterías publicadas: su ficha es la pública.
  const cafeSlug = cafeList.find((c) => c.id === visit.cafeId)?.slug;
  const cafeHref = admin ? `/diario/cafeterias/${visit.cafeId}` : cafeSlug ? `/c/${cafeSlug}` : null;

  return (
    <div className="flex flex-col gap-3">
      <VisitDetail visit={visit} dimensions={dimensions} />
      {cafeHref ? (
        <Link href={cafeHref} className="text-forest underline">
          Ver {visit.cafeName}
        </Link>
      ) : null}

      <details className="rounded-3xl bg-card shadow-soft p-4">
        <summary className="flex min-h-10 cursor-pointer items-center font-serif text-xl">Fotos ({visitPhotos.length})</summary>
        <div className="mt-3">
          <PhotoManager ownerType="visit" ownerId={visit.id} photos={visitPhotos} max={admin ? undefined : MAX_VISIT_PHOTOS} share={{ cafeName: visit.cafeName, canPublish: admin }} />
        </div>
      </details>

      <details className="rounded-3xl bg-card shadow-soft p-4">
        <summary className="flex min-h-10 cursor-pointer items-center font-serif text-xl">Editar visita</summary>
        <div className="mt-3">
          <VisitForm
            cafes={cafeList.map((c) => ({ id: c.id, name: c.name }))}
            dimensions={dimensions}
            moods={moods}
            visit={{ data: visit, visitedAt: toLocalInputValue(new Date(visit.visitedAt), APP_TIME_ZONE) }}
            initialMenu={menuItems.map((i) => ({ id: i.id, name: i.name }))}
          />
        </div>
      </details>

      <DeleteVisitButton visitId={visit.id} />
    </div>
  );
}
