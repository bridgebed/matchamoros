import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { toLocalMoment } from "@/modules/cafes/domain";
import { buildFilters, HOURS_FILTER } from "@/modules/directory/domain";
import { loadDirectory } from "@/modules/directory/server";
import { SearchTerms } from "@/modules/stats";
import { rankFilters, rankTerms, STATS_DAYS } from "@/modules/stats/domain";
import { loadSearches } from "@/modules/stats/server";
import { isAdmin } from "@/shared/lib/actions";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { Card, PageShell, Section } from "@/shared/ui/page-shell";
import { SkeletonList } from "@/shared/ui/skeleton";

export const metadata: Metadata = { title: "Lo que busca la gente" };

export default function SearchesPage() {
  return (
    <PageShell title="Lo que busca la gente" back={{ href: "/diario/admin/estadisticas", label: "Estadísticas" }}>
      <Suspense fallback={<SkeletonList label="Cargando búsquedas..." />}>
        <Searches />
      </Suspense>
    </PageShell>
  );
}

async function Searches() {
  const { data, error } = await loadOrError(async () => {
    if (!(await isAdmin())) redirect("/diario");
    return Promise.all([loadSearches(toLocalMoment(new Date(), APP_TIME_ZONE).date), loadDirectory()]);
  });
  if (error !== null) return <LoadError message={error} />;
  const [searches, directory] = data;
  if (!searches) return <LoadError message="La base de datos no está al día. Aplica la migración 20261228000000_search_stats.sql." />;
  const missing = rankTerms(searches, "empty");
  // El directorio sabe cómo se llama hoy cada filtro.
  const filters = rankFilters(searches, [HOURS_FILTER, ...buildFilters(directory.categories, directory.attributes)]);
  return (
    <>
      <p className="text-sm text-forest">Últimos {STATS_DAYS} días. No se sabe quién buscó.</p>
      <Section title="Buscaron y no salió nada">
        <p className="-mt-1 text-sm text-forest">Puede faltar la cafetería, o el producto en su menú.</p>
        {missing.length ? <SearchTerms terms={missing} /> : <Card>Nada por ahora. Aquí saldrá lo que busquen y no encuentren.</Card>}
      </Section>
      <Section title="Filtros y antojos más usados">
        <p className="-mt-1 text-sm text-forest">Ideas para tus posts y listas.</p>
        {filters.length ? <SearchTerms terms={filters} /> : <Card>Todavía nadie usa los filtros.</Card>}
      </Section>
    </>
  );
}
