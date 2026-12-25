import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BadgeDesk } from "@/modules/badges";
import { getBadgeRepository } from "@/modules/badges/server";
import { toLocalMoment } from "@/modules/cafes/domain";
import { getCafeRepository } from "@/modules/cafes/server";
import { toBadgeVisits } from "@/modules/journal";
import { getVisitRepository } from "@/modules/journal/server";
import { getPhotoRepository } from "@/modules/photos/server";
import { isAdmin } from "@/shared/lib/actions";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";
import { ToastProvider } from "@/shared/ui/toast";

export const metadata: Metadata = { title: "Insignias" };

export default function BadgesPage() {
  return (
    <ToastProvider>
      <PageShell title="Insignias" back={{ href: "/diario/admin", label: "Administración" }}>
        <Suspense fallback={<div aria-hidden className="h-80 animate-pulse rounded-3xl bg-leaf motion-reduce:animate-none" />}>
          <Desk />
        </Suspense>
      </PageShell>
    </ToastProvider>
  );
}

async function Desk() {
  const { data, error } = await loadOrError(async () => {
    const [badges, cafes, visits, photos] = await Promise.all([getBadgeRepository(), getCafeRepository(), getVisitRepository(), getPhotoRepository()]);
    return Promise.all([isAdmin(), badges.list(), cafes.listForAdmin(), visits.listRecent(1000), photos.listVisitCovers()]);
  });
  if (error !== null) return <LoadError message={error} />;
  const [admin, badges, cafes, visits, covers] = data;
  if (!admin) redirect("/diario");
  if (!badges) return <LoadError message="La base de datos no está al día. Aplica la migración 20261226000000_badges.sql." />;
  return (
    <BadgeDesk
      badges={badges}
      cafes={cafes.map(({ id, name }) => ({ id, name }))}
      visits={toBadgeVisits(visits, covers)}
      today={toLocalMoment(new Date(), APP_TIME_ZONE).date}
    />
  );
}
