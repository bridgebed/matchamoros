import type { RatingDimension, Visit } from "../data/visit-repository";
import { TASTING_SCALES } from "../domain/schemas";
import { visitScore } from "../domain/summary";
import { cups, formatMxn, formatVisitDate, moodLabel, weatherLabel } from "./format";

/** Vista de lectura de una visita, como una página del diario. */
export function VisitDetail({ visit, dimensions }: { visit: Visit; dimensions: RatingDimension[] }) {
  const score = visitScore(visit);
  const facts = [
    visit.companions ? `Con ${visit.companions}` : null,
    moodLabel(visit.mood),
    weatherLabel(visit.weather),
    visit.spentMxn !== null ? `Gasto: ${formatMxn(visit.spentMxn)}` : null,
  ].filter(Boolean);

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-latte bg-white/70 p-5 shadow-sm">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl leading-tight">{visit.cafeName}</h2>
          <p className="first-letter:uppercase text-coffee">{formatVisitDate(visit.visitedAt)}</p>
        </div>
        {score !== null ? (
          <span className="shrink-0 -rotate-6 rounded-full border-2 border-matcha px-3 py-1 font-bold text-matcha">
            {score.toFixed(1)}
          </span>
        ) : null}
      </header>

      {facts.length > 0 ? <p className="flex flex-wrap gap-x-3 text-coffee">{facts.map((f) => <span key={f}>{f}</span>)}</p> : null}

      {visit.tastings.length > 0 ? (
        <section>
          <h3 className="mb-2 font-serif text-xl">Lo que probé</h3>
          <ul className="flex flex-col gap-3">
            {visit.tastings.map((t) => (
              <li key={t.id} className="rounded-xl bg-cream/60 p-3">
                <p className="flex justify-between gap-2 font-semibold">
                  <span>{t.name}</span>
                  <span aria-label={`${t.score} de 5`}>{cups(t.score)}</span>
                </p>
                {t.wouldOrderAgain !== null ? (
                  <p className="text-sm text-coffee">{t.wouldOrderAgain ? "Lo volvería a pedir" : "No lo volvería a pedir"}</p>
                ) : null}
                {TASTING_SCALES.some((s) => t[s.key] !== null) ? (
                  <p className="text-sm text-coffee">
                    {TASTING_SCALES.filter((s) => t[s.key] !== null)
                      .map((s) => `${s.label} ${t[s.key]}/5`)
                      .join(" · ")}
                  </p>
                ) : null}
                {t.flavorNotes.length > 0 ? <p className="text-sm italic text-coffee">{t.flavorNotes.join(", ")}</p> : null}
                {t.notes ? <p className="mt-1">{t.notes}</p> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {Object.keys(visit.ratings).length > 0 ? (
        <section>
          <h3 className="mb-1 font-serif text-xl">La visita</h3>
          <ul>
            {dimensions
              .filter((d) => visit.ratings[d.key] !== undefined)
              .map((d) => (
                <li key={d.key} className="flex justify-between">
                  <span>{d.label}</span>
                  <span aria-label={`${visit.ratings[d.key]} de 5`}>{cups(visit.ratings[d.key])}</span>
                </li>
              ))}
          </ul>
        </section>
      ) : null}

      {visit.notes ? <p className="whitespace-pre-line font-serif text-lg leading-relaxed">{visit.notes}</p> : null}
    </article>
  );
}
