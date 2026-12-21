"use client";

import { useState } from "react";
import { Button, StatusMessage } from "@/shared/ui/form";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { deleteVisit } from "../actions/visit-actions";

/** Borrar pide una segunda confirmación en la misma pantalla (sin diálogos del navegador). */
export function DeleteVisitButton({ visitId }: { visitId: string }) {
  const [confirming, setConfirming] = useState(false);
  const remove = useActionFeedback();
  if (!confirming) {
    return (
      <Button variant="danger" onClick={() => setConfirming(true)}>
        Borrar visita
      </Button>
    );
  }
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-red-300 bg-red-50 p-3">
      <p className="text-red-800">¿Seguro? Se borran también sus catas y calificaciones.</p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => setConfirming(false)}>
          Cancelar
        </Button>
        <Button variant="danger" disabled={remove.pending} onClick={() => remove.run(() => deleteVisit(visitId))}>
          {remove.pending ? "Borrando…" : "Sí, borrar"}
        </Button>
      </div>
      {remove.result && !remove.result.ok ? <StatusMessage ok={false}>{remove.result.error}</StatusMessage> : null}
    </div>
  );
}
