import type { ReactNode } from "react";
import { formatShortDate } from "@/shared/lib/datetime";
import { AppLink } from "@/shared/ui/app-link";
import { Card, Section } from "@/shared/ui/page-shell";
import { PanelLink } from "@/shared/ui/panel-link";
import { MIN_VIEWS_FOR_DIRECTIONS, type CafeTotals, type StatsOverview } from "../domain/overview";
import { STATS_DAYS } from "../domain/stats";
import { OverviewList, type OverviewListKey } from "./overview-lists";

const SHOWN = 3;

const Total = ({ value, label }: { value: number; label: string }) => (
  <div className="flex flex-col-reverse justify-end rounded-3xl bg-leaf p-4">
    <dt className="text-sm font-bold leading-tight text-forest">{label}</dt>
    <dd className="font-serif text-3xl font-semibold leading-none">{value}</dd>
  </div>
);

function Block({ title, hint, list, rows, empty }: { title: string; hint: string; list: OverviewListKey; rows: CafeTotals[]; empty: ReactNode }) {
  return (
    <Section title={title}>
      <p className="-mt-1 text-sm text-forest">{hint}</p>
      {rows.length === 0 ? <Card>{empty}</Card> : <OverviewList list={list} rows={rows.slice(0, SHOWN)} />}
      {rows.length > SHOWN ? (
        <AppLink href={`/diario/admin/estadisticas/cafeterias?lista=${list}`} className="flex min-h-11 items-center self-start font-bold text-forest underline">
          Ver las {rows.length}
        </AppLink>
      ) : null}
    </Section>
  );
}

/** Resumen para decidir: cada bloque junta las cafeterías que piden hacer algo. */
export function StatsOverviewPanel({ overview, searchSummary }: { overview: StatsOverview; searchSummary: string }) {
  const { totals, comparableFrom } = overview;
  return (
    <>
      <p className="text-sm text-forest">Últimos {STATS_DAYS} días, sin contar lo que abres con tu cuenta.</p>
      <dl className="grid grid-cols-3 gap-2">
        <Total value={totals.view} label="visitas a fichas" />
        <Total value={totals.directions} label="en «Cómo llegar»" />
        <Total value={totals.contact} label="en contacto" />
      </dl>
      <Block
        title="Completa primero"
        hint="Las más vistas a las que les falta algo."
        list="completar"
        rows={overview.incomplete}
        empty={totals.view === 0 ? "Todavía no hay visitas en este periodo." : "Las que la gente está viendo ya están completas."}
      />
      <Block
        title="Van subiendo"
        hint="Últimos 7 días contra los 7 anteriores. Buen momento para un post."
        list="suben"
        rows={overview.rising}
        empty={
          comparableFrom
            ? `Faltan datos para comparar dos semanas. Se podrá desde el ${formatShortDate(comparableFrom)}.`
            : "Ninguna subió lo suficiente esta semana."
        }
      />
      <Block
        title="Las ven, pero no piden la ruta"
        hint="Muchas visitas y pocos toques en «Cómo llegar»."
        list="ruta"
        rows={overview.fewDirections}
        empty={`Ninguna por ahora. Se revisan las que tienen ${MIN_VIEWS_FOR_DIRECTIONS} visitas o más.`}
      />
      <div className="mt-2 flex flex-col gap-2">
        <PanelLink href="/diario/admin/estadisticas/cafeterias" title="Todas las cafeterías" summary="Compara visitas, «Cómo llegar» y contacto" />
        <PanelLink href="/diario/admin/estadisticas/busquedas" title="Lo que busca la gente" summary={searchSummary} />
      </div>
    </>
  );
}
