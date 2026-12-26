import { AppLink } from "@/shared/ui/app-link";
import { ChevronIcon } from "@/shared/ui/icons";
import { describeProgram, programTerms, type PublicProgram } from "../domain";
import { COLOR_STYLES, StampIcon } from "./card-art";

/** Franja de la ficha pública que invita a sacar la tarjeta (o a verla, si ya la tiene). */
export function LoyaltyStrip({ program }: { program: PublicProgram }) {
  return (
    <AppLink
      href={`/tarjetas/${program.slug}`}
      className={`cartulina relative flex items-center gap-3 rounded-2xl p-4 shadow-soft ${COLOR_STYLES[program.color].card}`}
    >
      <StampIcon stamp={program.stamp} size={36} className="shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block font-serif text-lg font-semibold">Cliente frecuente</span>
        <span className="block text-sm">{[describeProgram(program), ...programTerms(program)].join(" · ")}</span>
      </span>
      <ChevronIcon size={20} className="shrink-0" />
    </AppLink>
  );
}
