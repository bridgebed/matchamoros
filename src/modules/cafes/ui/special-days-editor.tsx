"use client";

import { useState } from "react";
import { Button, StatusMessage, TextInput } from "@/shared/ui/form";
import { CloseIcon, TrashIcon } from "@/shared/ui/icons";
import { Segmented } from "@/shared/ui/segmented";
import { SheetFooter, useSheet } from "@/shared/ui/sheet";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { weekdayOf } from "@/shared/lib/datetime";
import { saveCafeSpecialDays } from "../actions/cafe-actions";
import type { OpeningShift, SpecialDay, TimeRange } from "../domain/hours";
import { crossesMidnight, DEFAULT_RANGE } from "../domain/schedule";
import { holidaySuggestions, specialDayLabel } from "../domain/special-days";

const MODES = [
  { value: "closed", label: "Cerrado" },
  { value: "open", label: "Otro horario" },
] as const;

/**
 * Fechas en que la cafetería cierra o cambia su horario ("24 dic: cierra 3 p.m.").
 * Ese día manda sobre el horario semanal; al pasar la fecha vuelve solo al normal.
 */
export function SpecialDaysEditor({
  cafeId,
  initial,
  hours,
  today,
}: {
  cafeId: string;
  /** De hoy en adelante. */
  initial: SpecialDay[];
  /** Horario semanal, para proponer los turnos normales de ese día. */
  hours: OpeningShift[];
  today: string;
}) {
  const [days, setDays] = useState<SpecialDay[]>(initial);
  const { pending, result, run } = useActionFeedback();
  const sheet = useSheet();

  const suggestions = holidaySuggestions(today).filter((s) => !days.some((d) => d.date === s.date));
  const update = (index: number, patch: Partial<SpecialDay>) =>
    setDays((all) => all.map((d, i) => (i === index ? { ...d, ...patch } : d)));
  const add = (date: string, note: string | null) => setDays((all) => [...all, { date, note, ranges: [] }]);

  /** Los turnos que tendría ese día de la semana, para solo mover la hora que cambia. */
  function usualRanges(date: string): TimeRange[] {
    if (!date) return [DEFAULT_RANGE];
    const usual = hours.filter((h) => h.weekday === weekdayOf(date)).map(({ opensAt, closesAt }) => ({ opensAt, closesAt }));
    return usual.length ? usual : [DEFAULT_RANGE];
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-forest">Ese día cuenta esto en lugar del horario normal. Al pasar la fecha, vuelve solo al de siempre.</p>

      {days.map((day, index) => {
        const label = day.date ? specialDayLabel(day.date, today) : "Nueva fecha";
        const updateRange = (rangeIndex: number, patch: Partial<TimeRange>) =>
          update(index, { ranges: day.ranges.map((r, j) => (j === rangeIndex ? { ...r, ...patch } : r)) });
        return (
          <section key={index} aria-label={label} className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold">{label}</h3>
              <button
                type="button"
                onClick={() => setDays((all) => all.filter((_, i) => i !== index))}
                aria-label={`Quitar ${label}`}
                className="flex size-11 shrink-0 items-center justify-center rounded-xl text-forest"
              >
                <TrashIcon size={20} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <TextInput
                type="date"
                aria-label={`${label}: fecha`}
                className="min-w-0 px-3"
                min={today}
                value={day.date}
                onChange={(e) => update(index, { date: e.target.value })}
              />
              <TextInput
                aria-label={`${label}: motivo`}
                className="min-w-0 px-3"
                maxLength={60}
                placeholder="Motivo (opcional)"
                value={day.note ?? ""}
                onChange={(e) => update(index, { note: e.target.value })}
              />
            </div>
            <Segmented
              label="¿Abre?"
              size="sm"
              options={MODES}
              value={day.ranges.length ? "open" : "closed"}
              onChange={(mode) => update(index, { ranges: mode === "open" ? usualRanges(day.date) : [] })}
            />
            {day.ranges.map((range, rangeIndex) => (
              <div key={rangeIndex} className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <TextInput
                    type="time"
                    aria-label={`${label}: abre`}
                    className="min-w-0 flex-1 px-2 text-center font-bold"
                    value={range.opensAt}
                    onChange={(e) => updateRange(rangeIndex, { opensAt: e.target.value })}
                  />
                  <span aria-hidden className="font-extrabold">
                    a
                  </span>
                  <TextInput
                    type="time"
                    aria-label={`${label}: cierra`}
                    className="min-w-0 flex-1 px-2 text-center font-bold"
                    value={range.closesAt}
                    onChange={(e) => updateRange(rangeIndex, { closesAt: e.target.value })}
                  />
                  {day.ranges.length > 1 ? (
                    <button
                      type="button"
                      aria-label="Quitar este turno"
                      onClick={() => update(index, { ranges: day.ranges.filter((_, j) => j !== rangeIndex) })}
                      className="flex size-11 shrink-0 items-center justify-center text-forest"
                    >
                      <CloseIcon size={18} />
                    </button>
                  ) : null}
                </div>
                {crossesMidnight(range) ? (
                  <p className="text-sm font-bold text-bean">Cierra después de medianoche, al día siguiente.</p>
                ) : null}
              </div>
            ))}
            {day.ranges.length > 0 && day.ranges.length < 3 ? (
              <Button
                variant="ghost"
                className="self-start px-0"
                onClick={() => update(index, { ranges: [...day.ranges, { opensAt: "16:00", closesAt: "20:00" }] })}
              >
                + Otro turno
              </Button>
            ) : null}
          </section>
        );
      })}

      <div className="flex flex-col gap-2">
        <p className="text-sm font-extrabold">Agregar</p>
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s.date}
              type="button"
              onClick={() => add(s.date, s.note)}
              className="min-h-11 rounded-full border-[1.5px] border-forest px-4 text-sm font-extrabold text-forest"
            >
              {specialDayLabel(s.date, today)}
              {s.note ? ` · ${s.note}` : ""}
            </button>
          ))}
          <button
            type="button"
            onClick={() => add("", null)}
            className="min-h-11 rounded-full border-[1.5px] border-dashed border-forest px-4 text-sm font-extrabold text-forest"
          >
            + Otra fecha
          </button>
        </div>
      </div>

      <SheetFooter>
        <Button
          disabled={pending}
          onClick={() => run(() => saveCafeSpecialDays(cafeId, days), () => sheet?.done("Días especiales guardados"))}
        >
          {pending ? "Guardando..." : "Guardar días"}
        </Button>
        {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
      </SheetFooter>
    </div>
  );
}
