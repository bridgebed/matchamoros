"use client";

import { useOptimistic, useState, useTransition } from "react";
import type { LocalMoment } from "@/modules/cafes/domain";
import type { ActionResult } from "@/shared/lib/errors";
import { Button, StatusMessage } from "@/shared/ui/form";
import { NamedIcon } from "@/shared/ui/named-icon";
import { Switch } from "@/shared/ui/switch";
import { setHappeningPublished } from "../actions/happening-actions";
import type { AdminHappening } from "../data/happening-repository";
import { emptyDraft, HAPPENING_IDEAS, toDraft, type HappeningDraft } from "../domain/draft";
import { happeningPhase, type HappeningPhase } from "../domain/schedule";
import type { HappeningKind } from "../domain/schemas";
import { HappeningForm } from "./happening-form";
import { HappeningTicket } from "./happening-ticket";

const PHASES: readonly { key: HappeningPhase; label: string; empty: string }[] = [
  { key: "current", label: "Vigentes", empty: "Nada vigente por ahora." },
  { key: "upcoming", label: "Próximas", empty: "Nada programado para después." },
  { key: "past", label: "Pasadas", empty: "Todavía no termina ninguna." },
];

/** Eventos y promos de una cafetería: la lista por pestañas y, al tocar una o crear, su formulario. */
export function HappeningEditor({
  cafeId,
  items,
  kinds,
  now,
}: {
  cafeId: string;
  items: AdminHappening[];
  kinds: HappeningKind[];
  now: LocalMoment;
}) {
  const [draft, setDraft] = useState<HappeningDraft | null>(null);
  const [phase, setPhase] = useState<HappeningPhase>("current");
  const [notice, setNotice] = useState<ActionResult | null>(null);

  if (draft) {
    return (
      <HappeningForm
        cafeId={cafeId}
        initial={draft}
        kinds={kinds}
        now={now}
        onCancel={() => setDraft(null)}
        onDone={(message, savedPhase) => {
          setDraft(null);
          setNotice({ ok: true, data: undefined, message });
          if (savedPhase) setPhase(savedPhase);
        }}
      />
    );
  }

  const open = (next: HappeningDraft) => {
    setNotice(null);
    setDraft(next);
  };
  const byPhase = (key: HappeningPhase) => items.filter((h) => happeningPhase(h, now) === key);
  const shown = byPhase(phase);
  const firstKind = kinds.find((k) => k.key === "promo") ?? kinds[0];
  const ideas = HAPPENING_IDEAS.flatMap((idea) => {
    const kind = kinds.find((k) => k.key === idea.kindKey);
    return kind ? [{ idea, kind }] : [];
  });

  return (
    <div className="flex flex-col gap-4">
      <Button variant="special" disabled={!firstKind} onClick={() => open(emptyDraft(firstKind, now.date))}>
        + Nueva promo o evento
      </Button>

      {notice ? <StatusMessage ok={notice.ok}>{notice.ok ? notice.message : notice.error}</StatusMessage> : null}

      {items.length > 0 ? (
        <section className="flex flex-col gap-2.5" aria-label="Registradas">
          <div role="group" aria-label="Mostrar" className="flex gap-1 rounded-2xl bg-cream p-1">
            {PHASES.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                aria-pressed={phase === key}
                onClick={() => setPhase(key)}
                className={`min-h-11 flex-1 rounded-xl px-1 text-sm font-extrabold ${phase === key ? "bg-forest text-paper shadow-soft" : "text-ink"}`}
              >
                {label} · {byPhase(key).length}
              </button>
            ))}
          </div>
          {shown.length > 0 ? (
            <>
              <ul className="flex flex-col gap-2.5">
                {shown.map((h) => (
                  <li key={h.id}>
                    <HappeningTicket
                      happening={h}
                      now={now}
                      muted={!h.isPublished}
                      onSelect={() => open(toDraft(h))}
                      aside={phase === "past" ? null : <VisibilitySwitch item={h} onResult={setNotice} />}
                    />
                  </li>
                ))}
              </ul>
              <p className="text-sm text-forest">
                {phase === "past"
                  ? "Toca una para volver a programarla con fechas nuevas."
                  : "Toca una para editarla. El interruptor la muestra u oculta en el directorio sin borrarla."}
              </p>
            </>
          ) : (
            <p className="py-2 text-forest">{PHASES.find((p) => p.key === phase)?.empty}</p>
          )}
        </section>
      ) : null}

      <section hidden={ideas.length === 0} className="flex flex-col gap-2.5" aria-labelledby="hp-ideas">
        <h3 id="hp-ideas" className="font-serif text-xl font-semibold">
          Ideas rápidas
        </h3>
        <ul className="flex flex-wrap gap-2">
          {ideas.map(({ idea, kind }) => (
            <li key={idea.label}>
              <button
                type="button"
                onClick={() => open(idea.fill(kind, now.date))}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] border-dashed border-forest px-3.5 text-sm font-extrabold text-forest"
              >
                <NamedIcon icon={kind.icon} size={16} />
                {idea.label}
              </button>
            </li>
          ))}
        </ul>
        <p className="text-sm text-forest">Llenan el tipo, el título y el horario típico; tú solo ajustas.</p>
      </section>
    </div>
  );
}

function VisibilitySwitch({ item, onResult }: { item: AdminHappening; onResult: (result: ActionResult) => void }) {
  const [optimistic, setOptimistic] = useOptimistic(item.isPublished);
  const [pending, startTransition] = useTransition();
  return (
    <Switch
      hideLabel
      checked={optimistic}
      disabled={pending}
      label={`Mostrar "${item.title}" en el directorio`}
      onChange={(next) =>
        startTransition(async () => {
          setOptimistic(next);
          onResult(await setHappeningPublished(item.id, next));
        })
      }
    />
  );
}
