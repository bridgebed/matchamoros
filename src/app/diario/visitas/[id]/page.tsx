import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { loadMyBadges } from "@/modules/badges/server";
import { getCafeRepository } from "@/modules/cafes/server";
import { DeleteVisitButton, toBadgeVisits, VisitCelebration, VisitDetail, VisitForm } from "@/modules/journal";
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
import { PanelLink } from "@/shared/ui/panel-link";
import { SheetRow } from "@/shared/ui/sheet-row";
import { ToastProvider } from "@/shared/ui/toast";
import { SkeletonList } from "@/shared/ui/skeleton";

export const metadata: Metadata = { title: "Visita" };

export default function VisitPage({ params, searchParams }: PageProps<"/diario/visitas/[id]">) {
  return (
    <PageShell title="Mi visita" back={{ href: "/diario", label: "Mi diario" }}>
      <Suspense fallback={<SkeletonList label="Abriendo la página..." itemClassName="h-36" count={3} />}>
        <VisitView params={params} searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

/** `?nueva=1` llega al guardarla: enseña el sello y las insignias que se ganaron. */
async function VisitView({ params, searchParams }: PageProps<"/diario/visitas/[id]">) {
  const [{ id }, { nueva }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();

  const result = await loadOrError(async () => {
    const visits = await getVisitRepository();
    const visit = await visits.getById(id);
    if (!visit) return null;
    const [cafes, menu, photos] = await Promise.all([getCafeRepository(), getMenuRepository(), getPhotoRepository()]);
    const [dimensions, moods, cafeList, menuItems, visitPhotos, admin, all, visitCovers] = await Promise.all([
      visits.listRatingDimensions(),
      visits.listMoods(),
      cafes.listForAdmin(),
      menu.listByCafe(visit.cafeId),
      photos.listForOwner("visit", visit.id),
      isAdmin(),
      nueva === "1" ? visits.listRecent(1000) : null,
      nueva === "1" ? photos.listVisitCovers() : {},
    ]);
    const rewards = all
      ? {
          newStamp: !all.some((v) => v.id !== visit.id && v.cafeId === visit.cafeId),
          badges: (await loadMyBadges(toBadgeVisits(all, visitCovers), new Date(), visit.id))?.won ?? [],
        }
      : null;
    return { visit, dimensions, moods, cafeList, menuItems, visitPhotos, admin, rewards };
  });
  if (result.error !== null) return <LoadError message={result.error} />;
  if (!result.data) notFound();
  const { visit, dimensions, moods, cafeList, menuItems, visitPhotos, admin, rewards } = result.data;
  // Quien no administra solo recibe las cafeterías publicadas: su ficha es la pública.
  const cafeSlug = cafeList.find((c) => c.id === visit.cafeId)?.slug;
  const cafeHref = admin ? `/diario/cafeterias/${visit.cafeId}` : cafeSlug ? `/c/${cafeSlug}` : null;

  return (
    <ToastProvider>
      {rewards ? <VisitCelebration cafeId={visit.cafeId} cafeName={visit.cafeName} {...rewards} /> : null}
      <VisitDetail visit={visit} dimensions={dimensions} />
      <SheetRow
        title="Fotos"
        summary={visitPhotos.length ? `${visitPhotos.length} ${visitPhotos.length === 1 ? "foto" : "fotos"}` : "Agrega una para recordarla mejor"}
      >
        <PhotoManager ownerType="visit" ownerId={visit.id} photos={visitPhotos} max={admin ? undefined : MAX_VISIT_PHOTOS} share={{ cafeName: visit.cafeName, canPublish: admin }} />
      </SheetRow>
      <SheetRow title="Editar visita" summary="Lo que probaste, granos, notas y fecha">
        <VisitForm
          cafes={cafeList.map(({ id, name, neighborhood, lat, lng }) => ({ id, name, neighborhood, lat, lng }))}
          dimensions={dimensions}
          moods={moods}
          visit={{ data: visit, visitedAt: toLocalInputValue(new Date(visit.visitedAt), APP_TIME_ZONE) }}
          initialMenu={menuItems.map((i) => ({ id: i.id, name: i.name }))}
        />
      </SheetRow>
      {cafeHref ? <PanelLink href={cafeHref} title={visit.cafeName} summary="Ver la ficha de la cafetería" /> : null}

      <DeleteVisitButton visitId={visit.id} />
    </ToastProvider>
  );
}
