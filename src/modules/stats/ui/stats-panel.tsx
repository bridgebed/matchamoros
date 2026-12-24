"use client";

import { useState } from "react";
import { formatShortDate } from "@/shared/lib/datetime";
import { CAFE_EVENTS, STATS_DAYS, type StatsSummary } from "../domain/stats";

const visits = (n: number) => (n === 1 ? "1 visita" : `${n} visitas`);

function compare({ current, previous }: { current: number; previous: number | null }): string {
  if (previous === null) return "";
  if (current === previous) return `Igual que los ${STATS_DAYS} días anteriores`;
  return `${Math.abs(current - previous)} ${current > previous ? "más" : "menos"} que los ${STATS_DAYS} días anteriores`;
}

/** Totales de los últimos 30 días y las visitas de cada día. */
export function StatsPanel({ summary }: { summary: StatsSummary }) {
  const { totals, days } = summary;
  const [selected, setSelected] = useState<string | null>(null);
  const top = Math.max(...days.map((d) => d.views));
  const shown = days.find((d) => d.date === selected);

  return (
    <>
      <p className="text-sm text-forest">Últimos {STATS_DAYS} días. Cada persona cuenta una vez por visita al sitio; lo que abre tu equipo no se cuenta.</p>
      <dl className="flex flex-col divide-y divide-cream rounded-3xl bg-card px-4 shadow-soft">
        {CAFE_EVENTS.map(({ key, label }) => (
          <div key={key} className="flex items-center justify-between gap-3 py-3">
            <dt>
              <span className="block font-bold">{label}</span>
              <span className="text-sm text-forest">{compare(totals[key])}</span>
            </dt>
            <dd className="font-serif text-3xl font-semibold">{totals[key].current}</dd>
          </div>
        ))}
      </dl>
      {top > 0 ? (
        <section aria-label="Visitas por día" className="flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-extrabold">Visitas por día</h3>
            <p aria-live="polite" className="text-sm font-bold">
              {shown ? `${formatShortDate(shown.date)}: ${visits(shown.views)}` : `Tu mejor día: ${visits(top)}`}
            </p>
          </div>
          <div className="flex h-32 items-end gap-0.5 border-b border-latte" onPointerLeave={() => setSelected(null)}>
            {days.map((d) => (
              <button
                key={d.date}
                type="button"
                tabIndex={-1}
                aria-hidden
                onPointerEnter={() => setSelected(d.date)}
                onClick={() => setSelected(d.date)}
                className="flex h-full min-w-0 flex-1 items-end"
              >
                <span
                  style={{ height: `${(d.views / top) * 100}%` }}
                  className={`w-full rounded-t-[4px] bg-forest ${selected && selected !== d.date ? "opacity-40" : ""} ${d.views ? "min-h-1" : ""}`}
                />
              </button>
            ))}
          </div>
          <p aria-hidden className="flex justify-between text-xs font-bold text-forest">
            <span>{formatShortDate(days[0].date)}</span>
            <span>Hoy</span>
          </p>
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-forest">Ver los números</summary>
            <table className="w-full text-sm">
              <thead className="sr-only">
                <tr>
                  <th>Día</th>
                  <th>Visitas</th>
                </tr>
              </thead>
              <tbody>
                {days
                  .filter((d) => d.views > 0)
                  .reverse()
                  .map((d) => (
                    <tr key={d.date} className="border-t border-cream">
                      <td className="py-1.5">{formatShortDate(d.date)}</td>
                      <td className="py-1.5 text-right font-bold">{d.views}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </details>
        </section>
      ) : (
        <p className="text-forest">Todavía no hay visitas en este periodo. Comparte tu ficha o imprime su código QR para empezar.</p>
      )}
    </>
  );
}
