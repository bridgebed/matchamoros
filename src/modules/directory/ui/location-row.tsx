import { PinIcon } from "@/shared/ui/icons";

/** Desde dónde se miden las distancias y cómo cambiarlo. */
export function LocationRow({
  label,
  showLocate,
  locating,
  onLocate,
  onPick,
  message,
}: {
  label: string;
  showLocate: boolean;
  locating: boolean;
  onLocate: () => void;
  onPick: () => void;
  message: string | null;
}) {
  return (
    <div className="-mt-2 flex flex-col gap-1 text-sm text-forest">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex items-center gap-1 font-semibold">
          <PinIcon size={16} />
          {label}
        </span>
        {showLocate ? (
          <button type="button" disabled={locating} onClick={onLocate} className="min-h-9 font-bold underline disabled:opacity-60">
            {locating ? "Buscando…" : "Usar mi ubicación"}
          </button>
        ) : null}
        <button type="button" onClick={onPick} className="min-h-9 font-bold underline lg:hidden">
          Elegir en el mapa
        </button>
      </div>
      {message ? <p>{message}</p> : null}
    </div>
  );
}
