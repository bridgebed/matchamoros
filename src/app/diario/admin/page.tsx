import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminOverview } from "@/modules/admin";
import { loadAdminCatalog } from "@/modules/admin/server";
import { toLocalMoment } from "@/modules/cafes/domain";
import { SharedPhotosLink } from "@/modules/photos/server";
import { SuggestionsLink } from "@/modules/suggestions/server";
import { UsersLink } from "@/modules/users/server";
import { isAdmin } from "@/shared/lib/actions";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";
import { PanelLink } from "@/shared/ui/panel-link";
import { SkeletonList } from "@/shared/ui/skeleton";

export const metadata: Metadata = { title: "Administración" };

export default function AdminPage() {
  return (
    <PageShell title="Administración" back={{ href: "/diario", label: "Mi diario" }}>
      <Suspense fallback={<SkeletonList label="Abriendo el panel..." />}>
        <Panel />
      </Suspense>
    </PageShell>
  );
}

async function Panel() {
  const { data, error } = await loadOrError(() => Promise.all([isAdmin(), loadAdminCatalog()]));
  if (error !== null) return <LoadError message={error} />;
  const [admin, cafes] = data;
  if (!admin) redirect("/diario");
  return (
    <>
      <UsersLink />
      <SuggestionsLink />
      <SharedPhotosLink />
      <PanelLink href="/diario/admin/estadisticas" title="Estadísticas" summary="Qué completar, qué anunciar y qué busca la gente" />
      <PanelLink href="/diario/admin/insignias" title="Insignias" summary="Las que se ganan en el diario: reglas, fechas y dibujos" />
      <PanelLink href="/diario/admin/niveles" title="Niveles" summary="Qué incluye Básico, Plus y Pro" />
      <AdminOverview cafes={cafes} now={toLocalMoment(new Date(), APP_TIME_ZONE)} />
    </>
  );
}
