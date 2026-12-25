"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CAFE_STATUS_LABELS } from "@/modules/cafes";
import { describeGaps, PROFILE_GAPS, type ProfileGapKey } from "@/modules/cafes/domain";
import { TextInput } from "@/shared/ui/form";
import { BeanIcon, ChevronIcon } from "@/shared/ui/icons";
import { Segmented } from "@/shared/ui/segmented";
import { ShowMoreList } from "@/shared/ui/show-more-list";
import { CAFE_VIEWS, filterCafes, inView, type CafeListItem, type CafeView } from "../domain/catalog";

const VIEW_LABELS: Record<CafeView, string> = { todas: "Todas", pendientes: "Incompletas", ocultas: "Ocultas" };

/**
 * Todas las cafeterías con lo que le falta a cada una, buscador y filtros.
 * Con un filtro de lo que falta, cada renglón abre la ficha directo en esa hoja.
 */
export function CafeList({ cafes, initialView, initialGap }: { cafes: CafeListItem[]; initialView?: string; initialGap?: string }) {
  const [gap, setGap] = useState<ProfileGapKey | "">(PROFILE_GAPS.find((g) => g.key === initialGap)?.key ?? "");
  const [view, setView] = useState<CafeView>(gap ? "pendientes" : (CAFE_VIEWS.find((v) => v === initialView) ?? "todas"));
  const [query, setQuery] = useState("");
  const activeChip = useRef<HTMLButtonElement>(null);
  const shown = filterCafes(cafes, { view, gap, query });
  const active = PROFILE_GAPS.find((g) => g.key === gap);

  // Al llegar con un filtro puesto, su botón puede quedar fuera de la pantalla.
  // Con llaves: en Chrome reciente scrollIntoView devuelve una promesa y React la tomaría como limpieza.
  useEffect(() => {
    activeChip.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [gap]);

  const choose = (nextView: CafeView, nextGap: ProfileGapKey | "" = "") => {
    setView(nextView);
    setGap(nextGap);
    // En la dirección, para que al volver de una ficha siga el mismo filtro.
    const search = nextGap ? `?falta=${nextGap}` : nextView !== "todas" ? `?ver=${nextView}` : "";
    window.history.replaceState(null, "", window.location.pathname + search);
  };

  const chips = [
    { key: "" as const, label: "Todo" },
    ...PROFILE_GAPS.map((g) => ({ key: g.key, label: g.label, count: cafes.filter((c) => c.gaps.includes(g.key)).length })).filter(
      (g) => g.count > 0 || g.key === gap,
    ),
  ];

  return (
    <>
      <TextInput type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre o colonia" aria-label="Buscar cafetería" />
      <Segmented
        label="Ver"
        size="sm"
        options={CAFE_VIEWS.map((v) => ({ value: v, label: `${VIEW_LABELS[v]} ${cafes.filter((c) => inView(c, v)).length}` }))}
        value={view}
        onChange={(v) => choose(v || "todas")}
      />
      {view === "pendientes" ? (
        <div role="group" aria-label="Qué falta" className="-mx-5 flex shrink-0 gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {chips.map((c) => (
            <button
              key={c.key}
              ref={c.key === gap ? activeChip : undefined}
              type="button"
              aria-pressed={c.key === gap}
              onClick={() => choose("pendientes", c.key)}
              className={`min-h-11 shrink-0 rounded-full px-4 font-bold ${c.key === gap ? "bg-forest text-paper" : "bg-card text-ink shadow-soft"}`}
            >
              {c.label} {"count" in c ? c.count : null}
            </button>
          ))}
        </div>
      ) : null}
      <p role="status" className="text-sm text-forest">
        {shown.length === 1 ? "1 cafetería" : `${shown.length} cafeterías`}
        {active ? `. ${active.hint}.` : view === "pendientes" ? ", primero las que tienen más por completar." : "."}
      </p>

      {/* La llave regresa la lista al principio al cambiar de filtro o de búsqueda. */}
      <ShowMoreList
        key={`${view}|${gap}|${query}`}
        items={shown.map((cafe) => ({ key: cafe.id, node: <CafeRow cafe={cafe} gap={gap} /> }))}
      />
    </>
  );
}

function CafeRow({ cafe, gap }: { cafe: CafeListItem; gap: ProfileGapKey | "" }) {
  const missing = describeGaps(cafe.gaps);
  return (
    <Link
      href={`/diario/cafeterias/${cafe.id}${gap ? `?falta=${gap}` : ""}`}
      className="flex items-center gap-3 rounded-3xl bg-card p-3 shadow-soft"
    >
      {cafe.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cafe.photoUrl} alt="" loading="lazy" className="size-14 shrink-0 rounded-2xl object-cover" />
      ) : (
        <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-leaf">
          <BeanIcon size={18} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-serif text-lg font-semibold leading-tight">{cafe.name}</span>
        <span className="text-sm text-forest">
          {[cafe.place, cafe.isPublished ? null : "Oculta", cafe.status === "active" ? null : CAFE_STATUS_LABELS[cafe.status]].filter(Boolean).join(" · ")}
        </span>
        {missing ? (
          <span className="text-sm font-bold text-clay-deep">{missing}</span>
        ) : cafe.status === "closed" ? null : (
          <span className="text-sm font-bold text-matcha">Completa</span>
        )}
      </span>
      <ChevronIcon size={18} className="shrink-0 text-forest" />
    </Link>
  );
}
