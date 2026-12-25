import { formatShortDate } from "@/shared/lib/datetime";
import type { BadgeView } from "../domain/badges";
import { BadgeArt } from "./badge-art";

/** Insignias del pasaporte, ya en orden. Las temporales por ganar van a lo ancho, con su último día. */
export function BadgeList({ badges }: { badges: BadgeView[] }) {
  if (badges.length === 0) return null;
  return (
    <section aria-labelledby="insignias" className="flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-soft">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="insignias" className="font-serif text-xl font-semibold">
          Insignias
        </h2>
        <span className="text-sm font-extrabold">
          {badges.filter((b) => b.earnedOn).length} de {badges.length}
        </span>
      </div>
      <ul className="grid grid-cols-2 gap-2">
        {badges.map((b) => {
          const progress = b.goal ? `${b.count} de ${b.goal}` : null;
          if (b.endsOn) {
            return (
              <li key={b.id} className="col-span-2 flex items-center gap-3 rounded-2xl bg-promo p-3">
                <BadgeArt look={b.look} imageUrl={b.imageUrl} earned={false} className="size-16" />
                <span className="flex min-w-0 flex-col">
                  <span className="font-extrabold leading-tight">{b.name}</span>
                  <span className="text-sm leading-snug">{b.hint}</span>
                  <span className="text-sm font-extrabold text-clay-deep">
                    {progress ? `${progress} · ` : ""}Termina el {formatShortDate(b.endsOn)}
                  </span>
                </span>
              </li>
            );
          }
          return (
            <li
              key={b.id}
              className={`flex flex-col items-center gap-1 rounded-2xl p-3 text-center ${b.earnedOn ? "bg-leaf" : "border-2 border-dashed border-latte"}`}
            >
              <BadgeArt look={b.look} imageUrl={b.imageUrl} earned={b.earnedOn !== null} />
              <span className="font-extrabold leading-tight">{b.name}</span>
              <span className="text-sm leading-snug text-forest">{b.hint}</span>
              <span className="mt-auto text-sm font-extrabold">{b.earnedOn ? `Ganada el ${formatShortDate(b.earnedOn)}` : progress}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
