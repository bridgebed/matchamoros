import { AppLink } from "@/shared/ui/app-link";
import { cardSlots, describeProgram, type CustomerCard, type PublicProgram } from "../domain";
import { COLOR_STYLES, StampIcon } from "./loyalty-card";

const rowClass = "flex flex-col gap-3 rounded-3xl p-4 shadow-soft";

/** Todas las tarjetas de una persona; primero las que tienen un premio por recoger. */
export function MyCards({ cards }: { cards: CustomerCard[] }) {
  const sorted = [...cards].sort((a, b) => Number(b.rewards.length > 0) - Number(a.rewards.length > 0));
  return (
    <ul className="flex flex-col gap-3">
      {sorted.map((card) => (
        <li key={card.cafeId}>
          <AppLink href={`/tarjetas/${card.slug}`} className={`${rowClass} ${COLOR_STYLES[card.color].card}`}>
            <span className="flex items-center gap-3">
              <StampIcon stamp={card.stamp} size={34} className="shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block font-serif text-xl font-semibold leading-tight">{card.name}</span>
                <span className="block text-sm">{card.rewards[0] ? `Te espera: ${card.rewards[0].label}` : card.isOpen ? card.reward : "En pausa"}</span>
              </span>
              <span className="shrink-0 font-extrabold">
                {card.stamps} de {card.goal}
              </span>
            </span>
            <span aria-hidden className="flex flex-wrap gap-1.5">
              {cardSlots(card).map((s) => (
                <span key={s.number} className={`size-4 rounded-full border-2 border-current ${s.filled ? "bg-current" : ""}`} />
              ))}
            </span>
          </AppLink>
        </li>
      ))}
    </ul>
  );
}

/** Cafeterías donde todavía no saca su tarjeta. */
export function ProgramList({ programs }: { programs: PublicProgram[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {programs.map((p) => (
        <li key={p.cafeId}>
          <AppLink href={`/tarjetas/${p.slug}`} className="flex min-h-16 items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
            <span className={`flex size-11 shrink-0 items-center justify-center rounded-full ${COLOR_STYLES[p.color].card}`}>
              <StampIcon stamp={p.stamp} size={24} />
            </span>
            <span className="min-w-0">
              <span className="block font-extrabold">{p.name}</span>
              <span className="block text-sm text-forest">{describeProgram(p)}</span>
            </span>
          </AppLink>
        </li>
      ))}
    </ul>
  );
}
