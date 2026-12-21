"use client";

import { useState } from "react";
import { Button, StatusMessage, TextInput } from "@/shared/ui/form";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { saveCafeHours } from "../actions/cafe-actions";
import type { OpeningShift, Weekday } from "../domain/hours";

// Lunes primero, como se lee un horario en México.
const DAYS: { weekday: Weekday; label: string }[] = [
  { weekday: 1, label: "Lunes" },
  { weekday: 2, label: "Martes" },
  { weekday: 3, label: "Miércoles" },
  { weekday: 4, label: "Jueves" },
  { weekday: 5, label: "Viernes" },
  { weekday: 6, label: "Sábado" },
  { weekday: 0, label: "Domingo" },
];

export function HoursEditor({ cafeId, initial }: { cafeId: string; initial: OpeningShift[] }) {
  const [shifts, setShifts] = useState<OpeningShift[]>(initial);
  const { pending, result, run } = useActionFeedback();

  const update = (index: number, patch: Partial<OpeningShift>) =>
    setShifts((all) => all.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  const add = (weekday: Weekday) =>
    setShifts((all) => [...all, { weekday, opensAt: "08:00", closesAt: "20:00" }]);
  const remove = (index: number) => setShifts((all) => all.filter((_, i) => i !== index));

  /** Copia los turnos de un día a todos los demás. */
  const copyToAll = (weekday: Weekday) =>
    setShifts((all) => {
      const source = all.filter((s) => s.weekday === weekday);
      return DAYS.flatMap((d) => source.map((s) => ({ ...s, weekday: d.weekday })));
    });

  return (
    <div className="flex flex-col gap-3">
      {DAYS.map((day) => {
        const dayShifts = shifts.map((s, index) => ({ s, index })).filter(({ s }) => s.weekday === day.weekday);
        return (
          <div key={day.weekday} className="rounded-2xl border border-latte/70 p-3">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{day.label}</p>
              {dayShifts.length === 0 ? <span className="text-sm text-forest/70">Cerrado</span> : null}
            </div>
            {dayShifts.map(({ s, index }) => (
              <div key={index} className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-center gap-1">
                <TextInput
                  type="time"
                  className="px-2"
                  aria-label={`${day.label} abre`}
                  value={s.opensAt}
                  onChange={(e) => update(index, { opensAt: e.target.value })}
                />
                <span aria-hidden>a</span>
                <TextInput
                  type="time"
                  className="px-2"
                  aria-label={`${day.label} cierra`}
                  value={s.closesAt}
                  onChange={(e) => update(index, { closesAt: e.target.value })}
                />
                <Button variant="ghost" aria-label={`Quitar turno de ${day.label}`} className="px-2" onClick={() => remove(index)}>
                  ✕
                </Button>
              </div>
            ))}
            <div className="mt-1 flex flex-wrap gap-x-2">
              <Button variant="ghost" onClick={() => add(day.weekday)}>
                + Turno
              </Button>
              {dayShifts.length > 0 ? (
                <Button variant="ghost" onClick={() => copyToAll(day.weekday)}>
                  Copiar a todos los días
                </Button>
              ) : null}
            </div>
          </div>
        );
      })}
      <p className="text-sm text-forest/80">Si cierra después de medianoche, pon la hora de cierre del día siguiente (por ejemplo 18:00 a 01:00).</p>
      <Button disabled={pending} onClick={() => run(() => saveCafeHours(cafeId, shifts))}>
        {pending ? "Guardando..." : "Guardar horarios"}
      </Button>
      {result ? <StatusMessage ok={result.ok}>{result.ok ? result.message : result.error}</StatusMessage> : null}
    </div>
  );
}
