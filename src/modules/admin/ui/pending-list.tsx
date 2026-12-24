"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TextInput } from "@/shared/ui/form";
import { BeanIcon, ChevronIcon } from "@/shared/ui/icons";
import { ShowMoreList } from "@/shared/ui/show-more-list";
import { filterPending, PENDING_CHECKS, type PendingCafe, type PendingKey } from "../domain/catalog";

const SHORT = Object.fromEntries(PENDING_CHECKS.map((c) => [c.key, c.short])) as Record<PendingKey, string>;

/** Cafeterías por completar, con buscador y un filtro por cada dato que falta. */
export function PendingList({ cafes, initialKey }: { cafes: PendingCafe[]; initialKey?: string }) {
  const [key, setKey] = useState<PendingKey | "">(PENDING_CHECKS.find((c) => c.key === initialKey)?.key ?? "");
  const [query, setQuery] = useState("");
  const activeChip = useRef<HTMLButtonElement>(null);
  const shown = filterPending(cafes, key, query);
  const active = PENDING_CHECKS.find((c) => c.key === key);

  // Al llegar con un filtro puesto, su botón puede quedar fuera de la pantalla.
  // Con llaves: en Chrome reciente scrollIntoView devuelve una promesa y React la tomaría como limpieza.
  useEffect(() => {
    activeChip.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [key]);

  const choose = (next: PendingKey | "") => {
    setKey(next);
    // En la dirección, para que al volver de una ficha siga el mismo filtro.
    window.history.replaceState(null, "", next ? `?falta=${next}` : window.location.pathname);
  };

  const chips = [
    { key: "" as const, label: "Todas", count: cafes.length },
    ...PENDING_CHECKS.map((c) => ({ key: c.key, label: c.short, count: cafes.filter((cafe) => cafe.missing.includes(c.key)).length })),
  ].filter((c) => c.count > 0 || c.key === key);

  return (
    <>
      <TextInput type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre o colonia" aria-label="Buscar cafetería" />
      <div role="group" aria-label="Qué falta" className="-mx-5 flex shrink-0 gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
        {chips.map((c) => (
          <button
            key={c.key}
            ref={c.key === key ? activeChip : undefined}
            type="button"
            aria-pressed={c.key === key}
            onClick={() => choose(c.key)}
            className={`min-h-11 shrink-0 rounded-full px-4 font-bold ${c.key === key ? "bg-forest text-paper" : "bg-card text-ink shadow-soft"}`}
          >
            {c.label} {c.count}
          </button>
        ))}
      </div>
      <p role="status" className="text-sm text-forest">
        {shown.length === 1 ? "1 cafetería" : `${shown.length} cafeterías`}
        {active ? `. ${active.hint}.` : ", primero las que tienen más por completar."}
      </p>

      {/* La llave regresa la lista al principio al cambiar de filtro o de búsqueda. */}
      <ShowMoreList
        key={`${key}|${query}`}
        items={shown.map((cafe) => ({
          key: cafe.id,
          node: (
            <Link href={`/diario/cafeterias/${cafe.id}`} className="flex items-center gap-3 rounded-3xl bg-card p-3 shadow-soft">
              {cafe.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cafe.photoUrl} alt="" loading="lazy" className="size-14 shrink-0 rounded-2xl object-cover" />
              ) : (
                <span aria-hidden className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-leaf">
                  <BeanIcon size={18} />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block font-serif text-lg font-semibold leading-tight">{cafe.name}</span>
                <span className="text-sm text-forest">{cafe.place}</span>
                <span className="mt-1 flex flex-wrap gap-1">
                  {cafe.missing.map((m) => (
                    <span key={m} className="rounded-full bg-clay/25 px-2 py-0.5 text-xs font-bold text-clay-ink">
                      {SHORT[m]}
                    </span>
                  ))}
                </span>
              </span>
              <ChevronIcon size={18} className="shrink-0 text-forest" />
            </Link>
          ),
        }))}
      />
    </>
  );
}
