import { ShowMoreList } from "@/shared/ui/show-more-list";
import type { TermTotal } from "../domain/search-stats";
import { Bar, Figure } from "./figures";

/** Textos o filtros, de más a menos veces. */
export function SearchTerms({ terms }: { terms: TermTotal[] }) {
  const top = terms[0]?.total ?? 1;
  return (
    <ShowMoreList
      step={5}
      items={terms.map(({ term, label, total }) => ({
        key: term,
        node: (
          <div className="flex min-h-16 items-center gap-3 rounded-3xl bg-card px-4 py-3 shadow-soft">
            <span className="min-w-0 flex-1">
              <span className="block font-extrabold break-words">{label}</span>
              <Bar share={total / top} />
            </span>
            <Figure value={total} one="vez" many="veces" />
          </div>
        ),
      }))}
    />
  );
}
