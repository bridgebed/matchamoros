/** Pin fijo al centro de su contenedor. La punta del dibujo es el punto exacto que se guarda. */
export function CenterPin({ lifted = false }: { lifted?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
      <span className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-ink" />
      <svg
        viewBox="0 0 44 54"
        className={`absolute h-13.5 w-11 -translate-x-1/2 drop-shadow-md transition-transform duration-150 ${lifted ? "-translate-y-[calc(100%+0.75rem)]" : "-translate-y-full"}`}
      >
        <path d="M22 54C18 46 1 36 1 21.5a21 21 0 0 1 42 0C43 36 26 46 22 54Z" className="fill-forest" />
        <ellipse cx="22" cy="21.5" rx="7" ry="10" className="fill-bean" />
      </svg>
    </div>
  );
}
