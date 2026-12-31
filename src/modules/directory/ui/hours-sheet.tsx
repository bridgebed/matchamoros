"use client";

import { useId, useState } from "react";
import { formatTime, parseTime, type LocalMoment } from "@/modules/cafes/domain";
import { Button, Field, Select } from "@/shared/ui/form";
import { Segmented } from "@/shared/ui/segmented";
import { Sheet, SheetFooter } from "@/shared/ui/sheet";
import {
  chooseDayPart,
  DAY_PARTS,
  dayLabel,
  endTimes,
  isDayPart,
  moveStart,
  START_TIMES,
  suggestedWindow,
  upcomingWeekdays,
  type HoursWindow,
} from "../domain/hours-window";
import { Chip } from "./chip";

interface HoursEditorProps {
  value: HoursWindow | null;
  now: LocalMoment;
  /** Cuántas cafeterías quedarían con ese horario y los demás filtros. */
  countFor: (window: HoursWindow) => number;
  onChange: (window: HoursWindow | null) => void;
}

/** Hoja para pedir las que abren cierto día a ciertas horas. */
export function HoursSheet({ open, onClose, ...editor }: HoursEditorProps & { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} title="¿A qué hora quieres ir?" onClose={onClose}>
      <HoursEditor {...editor} />
    </Sheet>
  );
}

function HoursEditor({ value, now, countFor, onChange }: HoursEditorProps) {
  const id = useId();
  const [draft, setDraft] = useState(() => value ?? suggestedWindow(now));
  const count = countFor(draft);
  return (
    <>
      <fieldset>
        <legend className="mb-2 font-semibold">Día</legend>
        <div className="flex flex-wrap gap-2">
          {upcomingWeekdays(now).map((weekday) => (
            <Chip key={weekday} active={draft.weekday === weekday} onClick={() => setDraft({ ...draft, weekday })}>
              {dayLabel(weekday, now)}
            </Chip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">Hora</legend>
        <div className="flex flex-wrap gap-2">
          {DAY_PARTS.map((part) => (
            <Chip key={part.label} active={isDayPart(draft, part)} onClick={() => setDraft(chooseDayPart(draft, part, now))}>
              {part.label}
            </Chip>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Desde" htmlFor={`${id}-from`}>
          <Select id={`${id}-from`} value={draft.from} onChange={(e) => setDraft(moveStart(draft, e.target.value))}>
            {START_TIMES.map((t) => (
              <option key={t} value={t}>
                {formatTime(t)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Hasta" htmlFor={`${id}-to`}>
          <Select id={`${id}-to`} value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })}>
            {endTimes(draft.from).map((t) => (
              <option key={t} value={t}>
                {formatTime(t)}
                {parseTime(t) < parseTime(draft.from) ? " (día siguiente)" : ""}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Segmented
        label="Que estén abiertas"
        size="sm"
        options={[
          { value: "some", label: "Al menos una parte" },
          { value: "all", label: "Todo ese rato" },
        ]}
        value={draft.match}
        onChange={(match) => match && setDraft({ ...draft, match })}
      />
      {value ? (
        <Button variant="ghost" onClick={() => onChange(null)} className="self-start">
          Quitar horario
        </Button>
      ) : null}
      <SheetFooter>
        <Button disabled={count === 0} onClick={() => onChange(draft)}>
          {count === 0 ? "Ninguna a esa hora" : count === 1 ? "Ver 1 cafetería" : `Ver ${count} cafeterías`}
        </Button>
      </SheetFooter>
    </>
  );
}
