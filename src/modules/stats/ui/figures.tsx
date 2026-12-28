/** Número a la derecha de un renglón, con lo que cuenta debajo. */
export const Figure = ({ value, one, many }: { value: number; one: string; many: string }) => (
  <span className="shrink-0 text-right">
    <span className="block font-serif text-2xl font-semibold leading-none">{value}</span>
    <span className="text-xs text-forest">{value === 1 ? one : many}</span>
  </span>
);

/** Barra para comparar renglones de un vistazo; el número va aparte, en `Figure`. */
export const Bar = ({ share }: { share: number }) => (
  <span aria-hidden className="my-1.5 block h-2">
    <span style={{ width: `${share * 100}%` }} className="block h-full rounded-r-[4px] bg-forest" />
  </span>
);
