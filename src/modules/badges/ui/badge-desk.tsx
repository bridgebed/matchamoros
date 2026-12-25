"use client";

import { useState } from "react";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { moveKey } from "@/shared/lib/collections";
import { formatShortDate } from "@/shared/lib/datetime";
import { Button, StatusMessage } from "@/shared/ui/form";
import { MoveButton } from "@/shared/ui/move-button";
import { Sheet } from "@/shared/ui/sheet";
import { SheetRow } from "@/shared/ui/sheet-row";
import { useNotify } from "@/shared/ui/toast";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { reorderBadges } from "../actions/badge-actions";
import { badgeStatus, describeRule, type Badge } from "../domain/badges";
import { dateVisit, type BadgeVisit, type DatedVisit } from "../domain/visits";
import { BadgeArt } from "./badge-art";
import { BadgeForm, type BadgeCafe } from "./badge-form";

const STATUS_LABELS = { active: "Vigente", scheduled: "Programada", ended: "Terminó", retired: "Retirada" } as const;

/** Administración de las insignias. `visits` son las de quien administra: sirven para probar cada regla. */
export function BadgeDesk({ badges, cafes, visits, today }: { badges: Badge[]; cafes: BadgeCafe[]; visits: BadgeVisit[]; today: string }) {
  const [adding, setAdding] = useState(false);
  /** Mientras se ordena, todos los ids en su orden nuevo. */
  const [order, setOrder] = useState<string[] | null>(null);
  const { pending, result, run, reset } = useActionFeedback();
  const notify = useNotify();
  const [dated] = useState(() => visits.map((v) => dateVisit(v, APP_TIME_ZONE)));

  const groups = [
    { title: "Temporales", items: badges.filter((b) => b.isActive && b.startsOn) },
    { title: "Siempre", items: badges.filter((b) => b.isActive && !b.startsOn) },
    { title: "Retiradas", items: badges.filter((b) => !b.isActive) },
  ].filter((g) => g.items.length > 0);
  const byId = new Map(badges.map((b) => [b.id, b]));

  return (
    <>
      <p>Se ganan solas al registrar visitas. Quien ya ganó una la conserva, aunque cambies la regla o la retires.</p>
      <div className="flex gap-2">
        {order ? (
          <>
            <Button variant="secondary" className="flex-1" disabled={pending} onClick={() => setOrder(null)}>
              Cancelar
            </Button>
            <Button
              className="flex-1"
              disabled={pending}
              onClick={() =>
                run(
                  () => reorderBadges(order),
                  () => {
                    setOrder(null);
                    notify("Orden guardado");
                  },
                )
              }
            >
              {pending ? "Guardando..." : "Guardar orden"}
            </Button>
          </>
        ) : (
          <>
            <Button className="flex-[2]" onClick={() => setAdding(true)}>
              Nueva insignia
            </Button>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                reset();
                setOrder(badges.map((b) => b.id));
              }}
            >
              Ordenar
            </Button>
          </>
        )}
      </div>
      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}

      {groups.map(({ title, items }) => {
        const ids = items.map((b) => b.id);
        return (
          <section key={title} aria-label={title} className="flex flex-col gap-2">
            <h2 className="mt-2 font-serif text-xl font-semibold">{title}</h2>
            {order
              ? order
                  .filter((id) => ids.includes(id))
                  .map((id, i) => {
                    const badge = byId.get(id)!;
                    return (
                      <div key={id} className="flex min-h-16 items-center gap-2 rounded-3xl bg-card py-2 pl-4 pr-2 shadow-soft">
                        <BadgeArt look={badge.look} imageUrl={badge.imageUrl} earned className="size-10" />
                        <span className="min-w-0 flex-1 font-extrabold">{badge.name}</span>
                        <MoveButton label={`Subir ${badge.name}`} up disabled={i === 0} onClick={() => setOrder(moveKey(order, ids, id, -1))} />
                        <MoveButton label={`Bajar ${badge.name}`} disabled={i === ids.length - 1} onClick={() => setOrder(moveKey(order, ids, id, 1))} />
                      </div>
                    );
                  })
              : items.map((badge) => (
                  <BadgeRow key={badge.id} badge={badge} today={today} cafes={cafes} visits={dated} />
                ))}
          </section>
        );
      })}

      <Sheet open={adding} title="Nueva insignia" onClose={() => setAdding(false)} onDone={(m) => m && notify(m)}>
        <BadgeForm cafes={cafes} visits={dated} today={today} />
      </Sheet>
    </>
  );
}

function BadgeRow({ badge, today, cafes, visits }: { badge: Badge; today: string; cafes: BadgeCafe[]; visits: DatedVisit[] }) {
  const dates = badge.startsOn && badge.endsOn ? `${formatShortDate(badge.startsOn)} al ${formatShortDate(badge.endsOn)} · ${STATUS_LABELS[badgeStatus(badge, today)]}` : null;
  return (
    <SheetRow
      title={badge.name}
      sheetTitle="Editar insignia"
      icon={<BadgeArt look={badge.look} imageUrl={badge.imageUrl} earned className="size-13" />}
      summary={
        <>
          {describeRule(badge.rule)}
          {dates ? <span className="block font-bold text-clay-deep">{dates}</span> : null}
        </>
      }
    >
      <BadgeForm badge={badge} cafes={cafes} visits={visits} today={today} />
    </SheetRow>
  );
}
