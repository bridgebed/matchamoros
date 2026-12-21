"use client";

import { useState } from "react";
import { Button, StatusMessage, TextInput } from "@/shared/ui/form";
import { CloseIcon, TrashIcon } from "@/shared/ui/icons";
import { SheetFooter, useSheet } from "@/shared/ui/sheet";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { saveCafeHours } from "../actions/cafe-actions";
import type { CafeSchedule } from "../data/cafe-repository";
import type { OpeningShift } from "../domain/hours";
import {
  applyPreset,
  closedDays,
  crossesMidnight,
  DAY_NAME,
  DAY_SHORT,
  DEFAULT_RANGE,
  describeDays,
  describeSchedule,
  toBlocks,
  toggleDay,
  toShifts,
  WEEK_ORDER,
  type ScheduleBlock,
  type TimeRange,
} from "../domain/schedule";

/**
 * Horario por bloques de días: "L a V de 8 a 20" y "S y D de 9 a 14" son dos bloques,
 * no catorce relojes. Los días que no están en ningún bloque quedan cerrados.
 */
export function HoursEditor({
  cafeId,
  initial,
  copySources = [],
}: {
  cafeId: string;
  initial: OpeningShift[];
  /** Otras cafeterías con horario, para copiar el suyo. */
  copySources?: CafeSchedule[];
}) {
  const [blocks, setBlocks] = useState<ScheduleBlock[]>(() => toBlocks(initial));
  const [copying, setCopying] = useState(false);
  const { pending, result, run } = useActionFeedback();
  const sheet = useSheet();

  const sources = copySources.filter((s) => s.id !== cafeId);
  const preview = describeSchedule(toShifts(blocks));
  const closed = closedDays(blocks);

  const updateBlock = (index: number, patch: Partial<ScheduleBlock>) =>
    setBlocks((all) => all.map((b, i) => (i === index ? { ...b, ...patch } : b)));
  const updateRange = (index: number, rangeIndex: number, patch: Partial<TimeRange>) =>
    setBlocks((all) =>
      all.map((b, i) => (i === index ? { ...b, ranges: b.ranges.map((r, j) => (j === rangeIndex ? { ...r, ...patch } : r)) } : b)),
    );

  function copyFrom(id: string) {
    const source = sources.find((s) => s.id === id);
    if (source) setBlocks(toBlocks(source.hours));
    setCopying(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-extrabold">{blocks.length ? "Empezar de nuevo con" : "¿Cómo abre?"}</p>
        <div className="flex flex-wrap gap-2">
          <PresetChip onClick={() => setBlocks(applyPreset("all-week", blocks))}>Igual toda la semana</PresetChip>
          <PresetChip onClick={() => setBlocks(applyPreset("weekdays-weekend", blocks))}>Entre semana + finde</PresetChip>
          {sources.length ? (
            <PresetChip active={copying} onClick={() => setCopying((c) => !c)}>
              Copiar de otra
            </PresetChip>
          ) : null}
        </div>
        {copying ? (
          <label className="flex flex-col gap-1">
            <span className="text-sm font-bold">¿De cuál?</span>
            <select
              autoFocus
              defaultValue=""
              onChange={(e) => copyFrom(e.target.value)}
              className="min-h-12 w-full rounded-2xl border border-latte bg-card px-4 text-base"
            >
              <option value="" disabled>
                Elige una cafetería
              </option>
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      {blocks.map((block, index) => (
        <section key={index} aria-label={`Bloque ${index + 1}`} className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
          <div className="flex items-start justify-between gap-2">
            <div role="group" aria-label="Días" className="flex flex-1 justify-between gap-1">
              {WEEK_ORDER.map((day) => {
                const on = block.days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={on}
                    aria-label={DAY_NAME[day]}
                    onClick={() => setBlocks((all) => toggleDay(all, index, day))}
                    className={`h-11 min-w-0 flex-1 rounded-xl border text-sm font-extrabold ${
                      on ? "border-forest bg-forest text-paper" : "border-dashed border-latte text-forest/70"
                    }`}
                  >
                    {DAY_SHORT[day]}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setBlocks((all) => all.filter((_, i) => i !== index))}
              aria-label={`Quitar bloque ${block.days.length ? describeDays(block.days) : index + 1}`}
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-forest"
            >
              <TrashIcon size={20} />
            </button>
          </div>
          {block.days.length === 0 ? <p className="text-sm font-bold text-clay-deep">Elige al menos un día.</p> : null}

          {block.ranges.map((range, rangeIndex) => {
            const label = block.days.length ? describeDays(block.days) : `bloque ${index + 1}`;
            return (
              <div key={rangeIndex} className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <TextInput
                    type="time"
                    aria-label={`${label}: abre`}
                    className="min-w-0 flex-1 px-2 text-center font-bold"
                    value={range.opensAt}
                    onChange={(e) => updateRange(index, rangeIndex, { opensAt: e.target.value })}
                  />
                  <span aria-hidden className="font-extrabold">
                    a
                  </span>
                  <TextInput
                    type="time"
                    aria-label={`${label}: cierra`}
                    className="min-w-0 flex-1 px-2 text-center font-bold"
                    value={range.closesAt}
                    onChange={(e) => updateRange(index, rangeIndex, { closesAt: e.target.value })}
                  />
                  {block.ranges.length > 1 ? (
                    <button
                      type="button"
                      aria-label="Quitar este turno"
                      onClick={() => updateBlock(index, { ranges: block.ranges.filter((_, j) => j !== rangeIndex) })}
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
            );
          })}
          {block.ranges.length < 3 ? (
            <Button
              variant="ghost"
              className="self-start px-0"
              onClick={() => updateBlock(index, { ranges: [...block.ranges, { opensAt: "16:00", closesAt: "20:00" }] })}
            >
              + Otro turno (si cierra a mediodía)
            </Button>
          ) : null}
        </section>
      ))}

      {blocks.length === 0 || closed.length > 0 ? (
        <button
          type="button"
          onClick={() => setBlocks((all) => [...all, { days: closed, ranges: [all[0]?.ranges[0] ?? DEFAULT_RANGE] }])}
          className="min-h-12 rounded-2xl border-2 border-dashed border-forest font-extrabold text-forest"
        >
          + {blocks.length ? "Otro bloque de días" : "Capturar a mano"}
        </button>
      ) : null}

      {preview.length ? (
        <div className="rounded-2xl bg-leaf px-4 py-3">
          <p className="text-sm font-extrabold">Así se lee en la ficha</p>
          <ul className="mt-1">
            {preview.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ) : blocks.length === 0 && initial.length > 0 ? (
        <p className="rounded-2xl bg-cream px-4 py-3 text-sm font-bold">Al guardar se quita el horario.</p>
      ) : null}

      <SheetFooter>
        <Button disabled={pending} onClick={() => run(() => saveCafeHours(cafeId, toShifts(blocks)), () => sheet?.done("Horario guardado"))}>
          {pending ? "Guardando..." : "Guardar horario"}
        </Button>
        {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
      </SheetFooter>
    </div>
  );
}

function PresetChip({ active = false, onClick, children }: { active?: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-11 rounded-full border-[1.5px] border-forest px-4 text-sm font-extrabold ${active ? "bg-forest text-paper" : "text-forest"}`}
    >
      {children}
    </button>
  );
}
