import { AppLink } from "@/shared/ui/app-link";
import type { Visit } from "../data/visit-repository";
import { summarizeVisits } from "../domain/summary";
import { VisitCard } from "./visit-card";

/** Tu historial en una cafetería: resumen y visitas. */
export function CafeJournal({ cafeId, visits }: { cafeId: string; visits: Visit[] }) {
  const summary = summarizeVisits(visits);
  return (
    <div className="flex flex-col gap-3">
      {visits.length > 0 ? (
        <p className="text-forest">
          {summary.visits} {summary.visits === 1 ? "visita" : "visitas"}
          {summary.averageVisitScore !== null ? ` · visita ${summary.averageVisitScore.toFixed(1)}/5` : ""}
          {summary.averageTastingScore !== null ? ` · catas ${summary.averageTastingScore.toFixed(1)}/5` : ""}
        </p>
      ) : (
        <p className="text-forest">Aún no registras visitas aquí.</p>
      )}
      {visits.map((v) => (
        <VisitCard key={v.id} visit={v} showCafe={false} />
      ))}
      <AppLink
        href={`/diario/visitas/nueva?cafe=${cafeId}`}
        className="flex min-h-12 items-center justify-center rounded-2xl border border-forest font-semibold text-forest"
      >
        + Registrar visita aquí
      </AppLink>
    </div>
  );
}
