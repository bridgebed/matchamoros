import { ChevronIcon } from "./icons";

/** Flecha para subir o bajar un renglón al ordenar una lista. */
export const MoveButton = ({ label, up = false, disabled, onClick }: { label: string; up?: boolean; disabled: boolean; onClick: () => void }) => (
  <button
    type="button"
    aria-label={label}
    disabled={disabled}
    onClick={onClick}
    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-leaf text-forest disabled:opacity-35"
  >
    <ChevronIcon size={20} className={up ? "-rotate-90" : "rotate-90"} />
  </button>
);
