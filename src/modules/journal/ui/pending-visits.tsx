"use client";

import { Button, StatusMessage } from "@/shared/ui/form";
import { formatVisitDate } from "./format";
import { useOutbox } from "./use-outbox";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { fromLocalInputValue } from "@/shared/lib/datetime";

const localToIso = (value: string) => {
  try {
    return fromLocalInputValue(value, APP_TIME_ZONE).toISOString();
  } catch {
    return null;
  }
};

/** Visitas que siguen en el celular, arriba de la bitácora. */
export function PendingVisits() {
  const { pending, syncing, last, sync } = useOutbox();
  if (pending.length === 0) {
    return last && last.sent > 0 ? <StatusMessage ok>Se subieron {last.sent} visitas guardadas sin señal.</StatusMessage> : null;
  }
  return (
    <section className="flex flex-col gap-2 rounded-2xl border-2 border-dashed border-latte bg-cream/50 p-4">
      <h2 className="font-serif text-xl">
        ⏳ {pending.length === 1 ? "1 visita por subir" : `${pending.length} visitas por subir`}
      </h2>
      <p className="text-sm text-coffee">Están guardadas en tu celular. Se suben solas cuando vuelve la señal.</p>
      <ul className="flex flex-col gap-2">
        {pending.map((v) => {
          const iso = localToIso(v.payload.visitedAt);
          return (
            <li key={v.id} className="rounded-xl bg-white/70 p-3">
              <p className="font-serif text-lg leading-tight">{v.cafeName}</p>
              {iso ? <p className="text-sm text-coffee first-letter:uppercase">{formatVisitDate(iso)}</p> : null}
              {v.lastError ? <p className="mt-1 text-sm text-red-700">No se pudo subir: {v.lastError}</p> : null}
            </li>
          );
        })}
      </ul>
      <Button variant="secondary" disabled={syncing} onClick={() => void sync()}>
        {syncing ? "Subiendo…" : "Subir ahora"}
      </Button>
      {last?.offline ? <p className="text-sm text-coffee">Sigue sin haber señal. Lo intentaré de nuevo al volver.</p> : null}
    </section>
  );
}

/** Sin interfaz: sube la cola en cualquier pantalla de la app. */
export function OutboxAutoSync() {
  useOutbox();
  return null;
}
