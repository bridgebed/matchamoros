import type { PassportStamp } from "../domain/summary";

/** Tintas de los sellos, del logo. Cada cafetería conserva la suya. */
const INKS = ["text-forest", "text-clay-deep", "text-bean", "text-matcha"] as const;
const TILTS = ["-rotate-6", "rotate-3", "-rotate-2", "rotate-6", "-rotate-3", "rotate-2"] as const;
const SHOWN = 9;

/** Pasaporte del diario: un sello por cafetería visitada. */
export function Passport({ stamps }: { stamps: PassportStamp[] }) {
  const shown = stamps.slice(0, SHOWN);
  const empty = shown.length < 3 ? 3 - shown.length : (3 - (shown.length % 3)) % 3;
  return (
    <section aria-labelledby="pasaporte" className="rounded-3xl bg-card p-5 shadow-soft">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 id="pasaporte" className="font-serif text-xl font-semibold">
          Pasaporte
        </h2>
        <span className="text-sm font-bold text-matcha">
          {stamps.length === 1 ? "1 sello" : `${stamps.length} sellos`}
        </span>
      </div>
      <ul className="grid grid-cols-3 justify-items-center gap-x-2 gap-y-4">
        {shown.map((s, i) => (
          <li key={s.cafeId} className={`${INKS[i % INKS.length]} ${TILTS[i % TILTS.length]}`}>
            <div className="flex size-21 items-center justify-center rounded-full border-[3px] border-current">
              <div className="flex size-17 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-dashed border-current p-1.5 text-center text-[11px] font-extrabold uppercase leading-tight tracking-wide">
                <span className="line-clamp-3 hyphens-auto">{s.cafeName}</span>
              </div>
            </div>
          </li>
        ))}
        {Array.from({ length: empty }, (_, i) => (
          <li key={`vacio-${i}`} aria-hidden>
            <div className="flex size-21 items-center justify-center rounded-full border-2 border-dashed border-latte text-2xl font-bold text-latte">
              ?
            </div>
          </li>
        ))}
      </ul>
      {stamps.length > SHOWN ? (
        <p className="mt-3 text-center text-sm text-forest">y {stamps.length - SHOWN} más</p>
      ) : null}
    </section>
  );
}
