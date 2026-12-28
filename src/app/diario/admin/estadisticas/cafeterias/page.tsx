import type { Metadata } from "next";
import { Suspense } from "react";
import { CafeRanking, OverviewList } from "@/modules/stats";
import type { StatsOverview } from "@/modules/stats/domain";
import { loadOrError } from "@/shared/lib/errors";
import { LoadError } from "@/shared/ui/load-error";
import { Card, PageShell } from "@/shared/ui/page-shell";
import { SkeletonList } from "@/shared/ui/skeleton";
import { loadOverview } from "../load-overview";

export const metadata: Metadata = { title: "Estadísticas por cafetería" };

type Params = Pick<PageProps<"/diario/admin/estadisticas/cafeterias">, "searchParams">;

const BACK = { href: "/diario/admin/estadisticas", label: "Estadísticas" };

/** Las listas completas del resumen (`?lista=`). */
const LISTS = {
  completar: { title: "Completa primero", hint: "Las más vistas a las que les falta algo.", rows: (o: StatsOverview) => o.incomplete },
  suben: { title: "Van subiendo", hint: "Últimos 7 días contra los 7 anteriores.", rows: (o: StatsOverview) => o.rising },
  ruta: { title: "Las ven, pero no piden la ruta", hint: "Muchas visitas y pocos toques en «Cómo llegar».", rows: (o: StatsOverview) => o.fewDirections },
};
const isList = (value: unknown): value is keyof typeof LISTS => typeof value === "string" && Object.hasOwn(LISTS, value);

export default function CafeStatsPage({ searchParams }: Params) {
  return (
    <Suspense
      fallback={
        <PageShell title="Cafeterías" back={BACK}>
          <SkeletonList label="Cargando cafeterías..." />
        </PageShell>
      }
    >
      <Cafes searchParams={searchParams} />
    </Suspense>
  );
}

async function Cafes({ searchParams }: Params) {
  const { lista } = await searchParams;
  const list = isList(lista) ? lista : null;
  const { data: overview, error } = await loadOrError(loadOverview);
  return (
    <PageShell title={list ? LISTS[list].title : "Todas las cafeterías"} back={BACK}>
      {error !== null || !overview ? (
        <LoadError message={error ?? "La base de datos no está al día. Aplica la migración 20261225020000_cafe_stats_and_team.sql."} />
      ) : !list ? (
        <CafeRanking rows={overview.all} />
      ) : LISTS[list].rows(overview).length === 0 ? (
        <Card>Ninguna por ahora.</Card>
      ) : (
        <>
          <p className="text-sm text-forest">{LISTS[list].hint}</p>
          <OverviewList list={list} rows={LISTS[list].rows(overview)} />
        </>
      )}
    </PageShell>
  );
}
