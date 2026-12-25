import type { ReactNode } from "react";
import { formatMxn } from "@/shared/lib/money";
import { Beans } from "@/shared/ui/beans";
import type { RatingDimension, Visit } from "../data/visit-repository";
import { TASTING_SCALES } from "../domain/schemas";
import { visitScore } from "../domain/summary";
import { companionsLabel, formatVisitDate, moodLabel, weatherLabel } from "./format";

/** Vista de lectura de una visita, como ticket de cafetería con bordes perforados. */
export function VisitDetail({ visit, dimensions }: { visit: Visit; dimensions: RatingDimension[] }) {
  const score = visitScore(visit);
  const facts = [
    visit.companions ? companionsLabel(visit.companions) : null,
    visit.mood ? moodLabel(visit.mood) : null,
    weatherLabel(visit.weather),
    visit.spentMxn !== null ? formatMxn(visit.spentMxn) : null,
  ].filter((f): f is string => Boolean(f));
  const rated = dimensions.filter((d) => visit.ratings[d.key] !== undefined);

  const sections: ReactNode[] = [];
  if (visit.tastings.length > 0) {
    sections.push(
      <section key="catas" className="flex flex-col gap-3">
        <h3 className="font-serif text-lg font-semibold">Lo que probé</h3>
        <ul className="flex flex-col gap-3">
          {visit.tastings.map((t) => (
            <li key={t.id}>
              <p className="flex items-start justify-between gap-2 font-extrabold">
                <span>{t.name}</span>
                <Beans score={t.score} />
              </p>
              {TASTING_SCALES.some((s) => t[s.key] !== null) || t.flavorNotes.length > 0 ? (
                <p className="text-sm text-forest">
                  {[
                    ...TASTING_SCALES.filter((s) => t[s.key] !== null).map((s) => `${s.label} ${t[s.key]} de 5`),
                    t.flavorNotes.join(", ") || null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ) : null}
              {t.wouldOrderAgain !== null ? (
                <span
                  className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                    t.wouldOrderAgain ? "bg-leaf" : "bg-cream"
                  }`}
                >
                  {t.wouldOrderAgain ? "Lo volvería a pedir" : "No lo volvería a pedir"}
                </span>
              ) : null}
              {t.notes ? <p className="mt-1">{t.notes}</p> : null}
            </li>
          ))}
        </ul>
      </section>,
    );
  }
  if (rated.length > 0 || visit.notes) {
    sections.push(
      <section key="visita" className="flex flex-col gap-2">
        {rated.length > 0 ? (
          <>
            <h3 className="font-serif text-lg font-semibold">La visita</h3>
            <ul className="flex flex-col gap-1">
              {rated.map((d) => (
                <li key={d.key} className="flex items-center justify-between">
                  <span>{d.label}</span>
                  <Beans score={visit.ratings[d.key]} />
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {visit.notes ? (
          <p className="mt-1 whitespace-pre-line font-hand text-2xl leading-snug text-clay-deep">{visit.notes}</p>
        ) : null}
      </section>,
    );
  }

  return (
    <article className="rounded-3xl bg-card shadow-[0_6px_24px_rgb(47_69_53/0.1)]">
      <header className="flex flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-widest text-matcha">Ticket de visita</p>
            <h2 className="font-serif text-2xl font-semibold leading-tight">{visit.cafeName}</h2>
            <p className="first-letter:uppercase text-forest">{formatVisitDate(visit.visitedAt)}</p>
          </div>
          {score !== null ? (
            <span className="flex size-18 shrink-0 -rotate-[10deg] flex-col items-center justify-center rounded-full border-[3px] border-clay-deep text-clay-deep">
              <span className="font-serif text-2xl font-bold leading-none">{score.toFixed(1)}</span>
              <span className="text-[10px] font-extrabold tracking-wider">DE 5</span>
            </span>
          ) : null}
        </div>
        {facts.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5">
            {facts.map((f) => (
              <li key={f} className="rounded-full bg-paper px-3 py-1 text-sm font-bold">
                {f}
              </li>
            ))}
          </ul>
        ) : null}
      </header>
      {sections.map((s, i) => (
        <div key={i}>
          <Perforation />
          <div className="p-5">{s}</div>
        </div>
      ))}
    </article>
  );
}

/** Línea punteada con dos medias lunas en los bordes, como un ticket que se corta. */
function Perforation() {
  return (
    <div aria-hidden className="relative mx-5 border-t-2 border-dashed border-latte">
      <span className="absolute -left-8 -top-3 size-6 rounded-full bg-paper" />
      <span className="absolute -right-8 -top-3 size-6 rounded-full bg-paper" />
    </div>
  );
}
