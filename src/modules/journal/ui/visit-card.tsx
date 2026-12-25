import { formatMxn } from "@/shared/lib/money";
import { AppLink } from "@/shared/ui/app-link";
import { Beans } from "@/shared/ui/beans";
import type { Visit } from "../data/visit-repository";
import { visitScore } from "../domain/summary";
import { companionsLabel, formatVisitDate, moodLabel, visitDay } from "./format";

/** Página de la bitácora: una visita resumida, con etiqueta de fecha y la nota a mano. */
export function VisitCard({ visit, showCafe = true, photoUrl }: { visit: Visit; showCafe?: boolean; photoUrl?: string }) {
  const score = visitScore(visit);
  const day = visitDay(visit.visitedAt);
  return (
    <AppLink
      href={`/diario/visitas/${visit.id}`}
      className="flex gap-3.5 rounded-3xl bg-card p-4 shadow-soft transition active:scale-[0.97]"
    >
      <span
        aria-hidden
        className="flex w-13 shrink-0 flex-col items-center justify-center self-start rounded-2xl bg-leaf py-2"
      >
        <span className="text-xs font-extrabold uppercase">{day.weekday}</span>
        <span className="font-serif text-2xl font-semibold leading-none">{day.day}</span>
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {showCafe ? <p className="font-serif text-lg font-semibold leading-tight">{visit.cafeName}</p> : null}
            <p className="text-sm first-letter:uppercase text-forest">{formatVisitDate(visit.visitedAt)}</p>
          </div>
          {score !== null && !photoUrl ? <Beans score={score} /> : null}
        </div>
        {score !== null && photoUrl ? <Beans score={score} /> : null}
        {visit.notes ? <p className="mt-1 line-clamp-2 font-hand text-xl leading-tight text-clay-deep">{visit.notes}</p> : null}
        {visit.tastings.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-1">
            {visit.tastings.map((t) => (
              <li key={t.id} className="rounded-full bg-cream px-2.5 py-0.5 text-sm">
                {t.name}
              </li>
            ))}
          </ul>
        ) : null}
        <p className="mt-2 flex flex-wrap gap-x-3 text-sm text-forest">
          {visit.mood ? <span>{moodLabel(visit.mood)}</span> : null}
          {visit.spentMxn !== null ? <span>{formatMxn(visit.spentMxn)}</span> : null}
          {visit.companions ? <span>{companionsLabel(visit.companions)}</span> : null}
        </p>
      </div>
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- ya viene comprimida y servida por Supabase
        <img src={photoUrl} alt="" loading="lazy" className="size-20 shrink-0 rotate-3 rounded-xl border-4 border-paper object-cover shadow-soft" />
      ) : null}
    </AppLink>
  );
}
