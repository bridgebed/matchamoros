import type { Metadata } from "next";
import { Suspense } from "react";
import { toLocalMoment } from "@/modules/cafes/domain";
import { StatsOverviewPanel } from "@/modules/stats";
import { rankTerms } from "@/modules/stats/domain";
import { loadSearches } from "@/modules/stats/server";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { plural } from "@/shared/lib/text";
import { LoadError } from "@/shared/ui/load-error";
import { PageShell } from "@/shared/ui/page-shell";
import { SkeletonList } from "@/shared/ui/skeleton";
import { loadOverview } from "./load-overview";

export const metadata: Metadata = { title: "Estadísticas" };

export default function StatsPage() {
  return (
    <PageShell title="Estadísticas" back={{ href: "/diario/admin", label: "Administración" }}>
      <Suspense fallback={<SkeletonList label="Cargando estadísticas..." />}>
        <Overview />
      </Suspense>
    </PageShell>
  );
}

async function Overview() {
  const { data: overview, error } = await loadOrError(loadOverview);
  if (error !== null) return <LoadError message={error} />;
  if (!overview) return <LoadError message="La base de datos no está al día. Aplica la migración 20261225020000_cafe_stats_and_team.sql." />;
  // Las búsquedas son un renglón más: si fallan, lo demás se muestra igual.
  const { data: searches } = await loadOrError(() => loadSearches(toLocalMoment(new Date(), APP_TIME_ZONE).date));
  const missing = searches ? rankTerms(searches, "empty").length : 0;
  return (
    <StatsOverviewPanel
      overview={overview}
      searchSummary={missing ? plural(missing, "búsqueda sin resultados", "búsquedas sin resultados") : "Búsquedas sin resultados y filtros más usados"}
    />
  );
}
