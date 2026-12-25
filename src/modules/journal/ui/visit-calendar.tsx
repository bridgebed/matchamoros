"use client";

import { BeanIcon, ChevronIcon } from "@/shared/ui/icons";
import { monthGrid, shiftMonth } from "../domain/calendar";
import { formatMonthKey } from "./format";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

/** Mes con un grano en cada día que tomaste café. Tocar un día deja solo sus visitas. */
export function VisitCalendar({
  month,
  first,
  today,
  counts,
  selected,
  onMonth,
  onSelect,
}: {
  month: string;
  /** Mes de la visita más vieja: antes no hay nada que ver. */
  first: string;
  today: string;
  /** Visitas por fecha local. */
  counts: ReadonlyMap<string, number>;
  selected: string | null;
  onMonth: (month: string) => void;
  onSelect: (day: string | null) => void;
}) {
  const arrow = "flex size-11 items-center justify-center rounded-full bg-cream text-forest disabled:opacity-40";
  return (
    <section aria-label="Calendario de visitas" className="rounded-3xl bg-card p-4 shadow-soft">
      <div className="mb-2 flex items-center justify-between gap-2">
        <button type="button" aria-label="Mes anterior" disabled={month <= first} onClick={() => onMonth(shiftMonth(month, -1))} className={arrow}>
          <ChevronIcon size={18} className="rotate-180" />
        </button>
        <h2 aria-live="polite" className="font-serif text-xl font-semibold first-letter:uppercase">
          {formatMonthKey(month)}
        </h2>
        <button type="button" aria-label="Mes siguiente" disabled={month >= today.slice(0, 7)} onClick={() => onMonth(shiftMonth(month, 1))} className={arrow}>
          <ChevronIcon size={18} />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center">
        {WEEKDAYS.map((d, i) => (
          <span key={i} aria-hidden className="py-1 text-xs font-extrabold text-forest">
            {d}
          </span>
        ))}
        {monthGrid(month).map((day, i) => {
          if (!day) return <span key={`hueco-${i}`} />;
          const count = counts.get(day) ?? 0;
          const number = Number(day.slice(8));
          const ring = day === today ? "ring-2 ring-inset ring-clay" : "";
          if (count === 0) {
            return (
              <span key={day} className={`flex h-11 items-center justify-center rounded-xl text-sm text-forest ${ring}`}>
                {number}
              </span>
            );
          }
          const on = selected === day;
          return (
            <button
              key={day}
              type="button"
              aria-pressed={on}
              aria-label={`Día ${number}: ${count === 1 ? "1 visita" : `${count} visitas`}`}
              onClick={() => onSelect(on ? null : day)}
              className={`relative flex h-11 items-center justify-center rounded-xl transition-transform active:scale-90 ${on ? "bg-forest" : "bg-leaf"} ${ring}`}
            >
              <BeanIcon size={17} />
              <span className={`absolute right-1 top-0.5 text-[10px] font-extrabold ${on ? "text-paper" : ""}`}>{number}</span>
              {count > 1 ? (
                <span className={`absolute bottom-0.5 right-1 text-[10px] font-extrabold ${on ? "text-paper" : "text-clay-deep"}`}>×{count}</span>
              ) : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}
