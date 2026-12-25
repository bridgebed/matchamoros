import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { loadMyBadges } from "@/modules/badges/server";
import { toLocalMoment } from "@/modules/cafes/domain";
import { getCafeRepository } from "@/modules/cafes/server";
import { JournalBook, PendingVisits, toBadgeVisits } from "@/modules/journal";
import { getVisitRepository } from "@/modules/journal/server";
import { getPhotoRepository } from "@/modules/photos/server";
import { AccessPending } from "@/modules/users";
import { getUserRepository, ManagedCafeLinks } from "@/modules/users/server";
import { getAccess } from "@/shared/lib/actions";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { AppLink } from "@/shared/ui/app-link";
import { ListIcon, SlidersIcon, UserIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";
import { Skeleton, SkeletonList } from "@/shared/ui/skeleton";

export const metadata: Metadata = { title: "Mi diario" };

export default function JournalPage({ searchParams }: PageProps<"/diario">) {
  return (
    <PageShell
      title="Mi diario de café"
      eyebrow="Solo para ti"
      aside={
        <AppLink href="/diario/cuenta" aria-label="Mi cuenta" className="flex size-12 items-center justify-center rounded-full bg-card text-forest shadow-soft">
          <UserIcon size={22} />
        </AppLink>
      }
    >
      <PendingVisits />
      <Suspense fallback={<SkeletonList label="Abriendo tu diario..." />}>
        <JournalHome searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

const shortcutClass = "flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-card px-3 py-2 text-center font-bold leading-tight text-forest shadow-soft";

/** Lo que se ve depende de la cuenta: administrador, usuario con acceso o solicitud en revisión. */
async function JournalHome({ searchParams }: Pick<PageProps<"/diario">, "searchParams">) {
  const { data: access, error } = await loadOrError(getAccess);
  if (error !== null) return <LoadError message={error} />;
  if (!access) redirect("/login?next=/diario");
  if (access === "pending" || access === "blocked") {
    return <AccessPending blocked={access === "blocked"} />;
  }

  return (
    <>
      {access === "member" ? (
        <Suspense fallback={null}>
          <ManagedCafeLinks />
        </Suspense>
      ) : null}
      {access === "admin" ? (
        <nav aria-label="Administrar" className="grid grid-cols-2 gap-2">
          <AppLink href="/diario/cafeterias" className={shortcutClass}>
            <ListIcon size={20} className="shrink-0" />
            Cafeterías
          </AppLink>
          <AppLink href="/diario/admin" className={shortcutClass}>
            <SlidersIcon size={20} className="shrink-0" />
            <span>
              Administrar
              <Suspense fallback={null}>
                <RequestsBadge />
              </Suspense>
            </span>
          </AppLink>
        </nav>
      ) : null}
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Logbook searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** Solicitudes de acceso sin revisar. Si falla el conteo, el diario sigue abriendo. */
async function RequestsBadge() {
  const { data: requests } = await loadOrError(async () => (await getUserRepository()).countRequests());
  if (!requests) return null;
  return (
    <span className="block text-sm font-extrabold text-clay-deep">
      {requests === 1 ? "1 solicitud" : `${requests} solicitudes`}
    </span>
  );
}

async function Logbook({ searchParams }: Pick<PageProps<"/diario">, "searchParams">) {
  const { ver } = await searchParams;
  const { data, error } = await loadOrError(async () => {
    const [visits, cafes, photos] = await Promise.all([getVisitRepository(), getCafeRepository(), getPhotoRepository()]);
    const [list, cafeList, covers] = await Promise.all([visits.listRecent(1000), cafes.listForAdmin(), photos.listVisitCovers()]);
    return { visits: list, cafes: cafeList, covers, badges: (await loadMyBadges(toBadgeVisits(list, covers), new Date()))?.badges ?? null };
  });
  if (error !== null) return <LoadError message={error} />;
  const { visits, cafes, covers, badges } = data;
  return (
    <JournalBook
      visits={visits}
      covers={covers}
      cafes={cafes.filter((c) => c.isPublished && c.status === "active").map(({ id, slug, name }) => ({ id, slug, name }))}
      badges={badges}
      today={toLocalMoment(new Date(), APP_TIME_ZONE).date}
      initialTab={typeof ver === "string" ? ver : undefined}
    />
  );
}
