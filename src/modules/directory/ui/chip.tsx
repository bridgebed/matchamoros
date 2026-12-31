/** Botón redondeado que se prende y se apaga, para elegir filtros. */
export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-10 shrink-0 rounded-full px-3.5 text-sm font-bold transition ${
        active ? "bg-forest text-paper" : "bg-card text-ink shadow-soft"
      }`}
    >
      {children}
    </button>
  );
}
