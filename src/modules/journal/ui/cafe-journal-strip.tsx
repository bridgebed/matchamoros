import { AppLink } from "@/shared/ui/app-link";
import { BookIcon } from "@/shared/ui/icons";
import type { Visit } from "../data/visit-repository";
import { favoriteTasting } from "../domain/summary";

/** Franja privada en la ficha pública: tus visitas a esa cafetería y el atajo para registrar otra. */
export function CafeJournalStrip({ cafeId, visits }: { cafeId: string; visits: Visit[] }) {
  const favorite = favoriteTasting(visits);
  const summary =
    visits.length === 0
      ? "Todavía no registras ninguna visita."
      : [`${visits.length} ${visits.length === 1 ? "visita" : "visitas"}`, favorite ? `tu favorito: ${favorite}` : null].filter(Boolean).join(" · ");
  return (
    <section aria-labelledby="tu-diario" className="flex items-center gap-3 rounded-3xl bg-leaf p-4">
      <BookIcon size={26} className="shrink-0 text-forest" />
      <div className="min-w-0 flex-1">
        <h2 id="tu-diario" className="font-extrabold">
          Tu diario aquí
        </h2>
        <p className="text-sm">{summary}</p>
      </div>
      <AppLink
        href={`/diario/visitas/nueva?cafe=${cafeId}`}
        className="flex min-h-11 shrink-0 items-center rounded-full bg-forest px-4 text-sm font-extrabold text-paper"
      >
        Registrar
      </AppLink>
    </section>
  );
}
