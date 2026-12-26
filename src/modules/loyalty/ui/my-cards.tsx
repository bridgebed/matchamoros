import { APP_NAME } from "@/shared/lib/config";
import { AppLink } from "@/shared/ui/app-link";
import { describeProgram, type CustomerCard, type PublicProgram } from "../domain";
import { COLOR_STYLES, StampIcon } from "./card-art";

const TILT = ["-rotate-[0.7deg]", "rotate-[0.6deg]", "-rotate-[0.4deg]", "rotate-[0.8deg]"];

/** El tarjetero: todas las tarjetas de una persona, encimadas; primero las que tienen un premio por recoger. */
export function MyCards({ cards }: { cards: CustomerCard[] }) {
  const sorted = [...cards].sort((a, b) => Number(b.rewards.length > 0) - Number(a.rewards.length > 0));
  return (
    <div className="relative overflow-hidden rounded-[1.625rem] bg-bean shadow-[0_12px_26px_rgb(47_69_53/0.24)]">
      <div aria-hidden className="absolute inset-0 bg-linear-to-b from-black/45 to-black/20" />
      <ul className="relative px-3.5 pb-11 pt-5">
        {sorted.map((card, i) => (
          <li key={card.cafeId} className={`h-16 last:h-40 ${TILT[i % TILT.length]}`}>
            <AppLink
              href={`/tarjetas/${card.slug}`}
              className={`cartulina relative flex h-48 items-start rounded-[13px] px-4 pt-2.5 shadow-[0_-4px_9px_rgb(0_0_0/0.24)] active:-translate-y-3 ${COLOR_STYLES[card.color].card}`}
            >
              <span className="relative flex min-h-11 w-full items-center gap-3">
                <StampIcon stamp={card.stamp} size={27} className="shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-serif text-xl font-semibold leading-tight">{card.name}</span>
                  {card.rewards[0] || !card.isOpen ? (
                    <span className="block truncate text-sm font-bold">{card.rewards[0] ? `Te espera: ${card.rewards[0].label}` : "En pausa"}</span>
                  ) : null}
                </span>
                <span className="shrink-0 font-extrabold">
                  {card.stamps} de {card.goal}
                </span>
              </span>
            </AppLink>
          </li>
        ))}
      </ul>
      <div
        aria-hidden
        className="cartulina pointer-events-none absolute inset-x-0 bottom-0 grid h-28 place-items-center rounded-t-2xl bg-bean shadow-[0_-5px_12px_rgb(0_0_0/0.35),inset_0_1px_0_rgb(255_255_255/0.22)]"
      >
        <span className="absolute inset-2.5 rounded-xl rounded-b-[1.1rem] border-2 border-dashed border-promo/60" />
        <span className="relative font-serif text-2xl font-semibold text-promo/80 [text-shadow:0_-1px_0_rgb(0_0_0/0.42)]">{APP_NAME}</span>
      </div>
    </div>
  );
}

/** Cafeterías donde todavía no saca su tarjeta. */
export function ProgramList({ programs }: { programs: PublicProgram[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {programs.map((p) => (
        <li key={p.cafeId}>
          <AppLink href={`/tarjetas/${p.slug}`} className="flex min-h-16 items-center gap-3 rounded-3xl bg-card p-4 shadow-soft">
            <span className={`cartulina relative flex h-10 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg shadow-soft ${COLOR_STYLES[p.color].card}`}>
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
