import type { Badge } from "../domain/badges";

/** Insignias: primero las ganadas; las demás dicen cómo ganarlas y cuánto falta. */
export function BadgeList({ badges }: { badges: Badge[] }) {
  const sorted = [...badges].sort((a, b) => Number(b.earned) - Number(a.earned) || b.count / b.goal - a.count / a.goal);
  return (
    <section aria-labelledby="insignias" className="flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-soft">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="insignias" className="font-serif text-xl font-semibold">
          Insignias
        </h2>
        <span className="text-sm font-extrabold">
          {badges.filter((b) => b.earned).length} de {badges.length}
        </span>
      </div>
      <ul className="grid grid-cols-2 gap-2">
        {sorted.map((b) => (
          <li key={b.key} className={`flex flex-col gap-1 rounded-2xl p-3 ${b.earned ? "bg-leaf" : "border-2 border-dashed border-latte"}`}>
            <span aria-hidden className={`text-3xl leading-none ${b.earned ? "" : "opacity-50 grayscale"}`}>
              {b.emoji}
            </span>
            <span className="font-extrabold leading-tight">{b.name}</span>
            <span className="text-sm leading-snug text-forest">{b.hint}</span>
            <span className="mt-auto text-sm font-extrabold">{b.earned ? "¡Ganada!" : `${b.count} de ${b.goal}`}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
