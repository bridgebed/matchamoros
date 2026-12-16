import Link from "next/link";
import type { Visit } from "../data/visit-repository";
import { visitScore } from "../domain/summary";
import { cups, formatMxn, formatVisitDate, moodLabel } from "./format";

/** Página de la bitácora: una visita resumida, con sello de fecha. */
export function VisitCard({ visit, showCafe = true }: { visit: Visit; showCafe?: boolean }) {
  const score = visitScore(visit);
  return (
    <Link
      href={`/diario/visitas/${visit.id}`}
      className="block rounded-2xl border border-latte bg-white/70 p-4 shadow-sm transition active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          {showCafe ? <p className="font-serif text-lg leading-tight">{visit.cafeName}</p> : null}
          <p className="text-sm first-letter:uppercase text-coffee">{formatVisitDate(visit.visitedAt)}</p>
        </div>
        {score !== null ? (
          <span className="shrink-0 -rotate-6 rounded-full border-2 border-matcha px-2 py-0.5 text-sm font-bold text-matcha">
            {score.toFixed(1)}
          </span>
        ) : null}
      </div>
      {visit.tastings.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-1">
          {visit.tastings.map((t) => (
            <li key={t.id} className="rounded-full bg-cream px-2 py-0.5 text-sm">
              {t.name} <span aria-label={`${t.score} de 5`}>{cups(t.score)}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-2 flex flex-wrap gap-x-3 text-sm text-coffee">
        {visit.mood ? <span>{moodLabel(visit.mood)}</span> : null}
        {visit.spentMxn !== null ? <span>{formatMxn(visit.spentMxn)}</span> : null}
        {visit.companions ? <span>con {visit.companions}</span> : null}
      </p>
      {visit.notes ? <p className="mt-2 line-clamp-2 text-espresso/80">{visit.notes}</p> : null}
    </Link>
  );
}
