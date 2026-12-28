"use client";

import { useState, type ReactNode } from "react";
import { describeGaps, PROFILE_GAPS } from "@/modules/cafes/domain";
import { normalizeText, plural } from "@/shared/lib/text";
import { AppLink } from "@/shared/ui/app-link";
import { TextInput } from "@/shared/ui/form";
import { ChevronIcon } from "@/shared/ui/icons";
import { Segmented } from "@/shared/ui/segmented";
import { ShowMoreList } from "@/shared/ui/show-more-list";
import type { CafeTotals } from "../domain/overview";
import { STATS_DAYS, type CafeEvent } from "../domain/stats";
import { Bar, Figure } from "./figures";

/** Las listas del resumen que piden hacer algo; cada una abre lo que toca hacer. */
export type OverviewListKey = "completar" | "suben" | "ruta";

const visits = (n: number) => plural(n, "visita", "visitas");

/** Abre la ficha en lo primero que le falta o, si está completa, en sus estadísticas. */
function editHref({ cafe }: CafeTotals) {
  const gap = PROFILE_GAPS.find((g) => cafe.gaps.includes(g.key));
  return `/diario/cafeterias/${cafe.id}?desde=estadisticas${gap ? `&falta=${gap.key}` : ""}`;
}

const RowLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <AppLink href={href} className="flex min-h-16 items-center gap-3 rounded-3xl bg-card px-4 py-3 shadow-soft">
    {children}
    <ChevronIcon size={18} className="shrink-0 text-forest" />
  </AppLink>
);

const RowText = ({ name, detail, gaps }: { name: string; detail?: string; gaps?: string | null }) => (
  <span className="min-w-0 flex-1">
    <span className="block font-extrabold">{name}</span>
    {detail ? <span className="block text-sm text-forest">{detail}</span> : null}
    {gaps ? <span className="block text-sm font-bold text-clay-deep">{gaps}</span> : null}
  </span>
);

const ROWS: Record<OverviewListKey, (row: CafeTotals) => ReactNode> = {
  completar: (row) => (
    <RowLink href={editHref(row)}>
      <RowText name={row.cafe.name} gaps={describeGaps(row.cafe.gaps)} />
      <Figure value={row.totals.view} one="visita" many="visitas" />
    </RowLink>
  ),
  suben: (row) => (
    <div className="flex min-h-16 items-center gap-3 rounded-3xl bg-card px-4 py-3 shadow-soft">
      <RowText name={row.cafe.name} detail={`${visits(row.week)}, antes ${row.previousWeek}`} />
      <AppLink
        href={`/diario/admin/posts?cafe=${row.cafe.id}`}
        aria-label={`Crear post de ${row.cafe.name}`}
        className="flex min-h-11 shrink-0 items-center rounded-full bg-forest px-3.5 text-sm font-extrabold text-paper"
      >
        Crear post
      </AppLink>
    </div>
  ),
  ruta: (row) => (
    <RowLink href={editHref(row)}>
      <RowText name={row.cafe.name} detail={`${visits(row.totals.view)} · ${row.totals.directions} en «Cómo llegar»`} gaps={describeGaps(row.cafe.gaps)} />
    </RowLink>
  ),
};

export function OverviewList({ list, rows }: { list: OverviewListKey; rows: CafeTotals[] }) {
  return <ShowMoreList items={rows.map((row) => ({ key: row.cafe.id, node: ROWS[list](row) }))} />;
}

const METRICS: { value: CafeEvent; label: string; one: string; many: string }[] = [
  { value: "view", label: "Visitas", one: "visita", many: "visitas" },
  { value: "directions", label: "Cómo llegar", one: "toque", many: "toques" },
  { value: "contact", label: "Contacto", one: "toque", many: "toques" },
];

const describeOthers = ({ totals }: CafeTotals, shown: CafeEvent) =>
  [
    shown === "view" ? null : visits(totals.view),
    shown === "directions" ? null : `${totals.directions} en «Cómo llegar»`,
    shown === "contact" ? null : `${totals.contact} en contacto`,
  ]
    .filter(Boolean)
    .join(" · ");

/** Todas las cafeterías ordenadas por lo que se elija; cada una abre sus estadísticas por día. */
export function CafeRanking({ rows }: { rows: CafeTotals[] }) {
  const [metric, setMetric] = useState<CafeEvent>("view");
  const [query, setQuery] = useState("");
  const { one, many } = METRICS.find((m) => m.value === metric)!;
  const top = Math.max(1, ...rows.map((r) => r.totals[metric]));
  const wanted = normalizeText(query);
  // `rows` ya viene por visitas: ese orden desempata.
  const shown = rows.filter((r) => normalizeText(`${r.cafe.name} ${r.cafe.place}`).includes(wanted)).sort((a, b) => b.totals[metric] - a.totals[metric]);

  return (
    <>
      <TextInput type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre o colonia" aria-label="Buscar cafetería" />
      <Segmented label="Ordenar por" size="sm" options={METRICS} value={metric} onChange={(v) => setMetric(v || "view")} />
      <p role="status" className="text-sm text-forest">
        {plural(shown.length, "cafetería", "cafeterías")}, últimos {STATS_DAYS} días. Toca una para ver sus días.
      </p>
      <ShowMoreList
        key={`${metric}|${query}`}
        items={shown.map((row) => ({
          key: row.cafe.id,
          node: (
            <RowLink href={`/diario/cafeterias/${row.cafe.id}?desde=estadisticas`}>
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold">{row.cafe.name}</span>
                <Bar share={row.totals[metric] / top} />
                <span className="block text-sm text-forest">{describeOthers(row, metric)}</span>
              </span>
              <Figure value={row.totals[metric]} one={one} many={many} />
            </RowLink>
          ),
        }))}
      />
    </>
  );
}
