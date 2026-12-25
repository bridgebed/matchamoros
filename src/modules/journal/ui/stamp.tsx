/** Tintas de los sellos, del logo. */
const INKS = ["text-forest", "text-clay-deep", "text-bean", "text-matcha"] as const;
const TILTS = ["-rotate-6", "rotate-3", "-rotate-2", "rotate-6", "-rotate-3", "rotate-2"] as const;

/** Cada cafetería conserva su tinta y su inclinación, sin importar en qué lugar salga. */
const seedOf = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);

/** Sello redondo de una cafetería. */
export function Stamp({ cafeId, name }: { cafeId: string; name: string }) {
  const seed = seedOf(cafeId);
  return (
    <span className={`flex size-21 items-center justify-center rounded-full border-[3px] border-current ${INKS[seed % INKS.length]} ${TILTS[seed % TILTS.length]}`}>
      <span className="flex size-17 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-dashed border-current p-1.5 text-center text-[11px] font-extrabold uppercase leading-tight tracking-wide">
        <span className="line-clamp-3 hyphens-auto">{name}</span>
      </span>
    </span>
  );
}
