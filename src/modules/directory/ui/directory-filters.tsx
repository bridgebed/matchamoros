import { Button } from "@/shared/ui/form";
import { ClockIcon, DiceIcon, SearchIcon, SlidersIcon } from "@/shared/ui/icons";
import type { FilterSpec } from "../domain/filters";
import { HOURS_FILTER } from "../domain/hours-window";
import { DISTANCE_OPTIONS_KM } from "../domain/url-state";
import { Chip } from "./chip";

const GROUP_LABELS: Record<FilterSpec["group"], string> = {
  estado: "",
  precio: "Precio",
  bebida: "Bebidas",
  amenidad: "Amenidades",
};

/** Los que van siempre a la vista; el resto vive en el panel de filtros. */
export const isQuickFilter = (f: FilterSpec) => f.group === "estado" || f.group === "precio" || f.id === "bebida-matcha";

/** Búsqueda, filtros rápidos y botón del panel; van arriba de la lista y sobre el mapa. */
export function SearchControls({
  text,
  onText,
  quickFilters,
  active,
  onToggle,
  hoursLabel,
  onHours,
  panelCount,
  showFilters,
  onToggleFilters,
  onLucky,
  rolling,
}: {
  text: string;
  onText: (v: string) => void;
  quickFilters: FilterSpec[];
  active: Set<string>;
  onToggle: (id: string) => void;
  /** El rango de horas elegido ("Vie 7 a 9 p.m."), o null. */
  hoursLabel: string | null;
  onHours: () => void;
  panelCount: number;
  showFilters: boolean;
  onToggleFilters: () => void;
  onLucky: () => void;
  /** El dado está girando. */
  rolling: boolean;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex gap-2">
        <label className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-card px-4 shadow-soft focus-within:ring-2 focus-within:ring-forest/30">
          <SearchIcon size={20} className="shrink-0 text-matcha" />
          <input
            type="search"
            aria-label="Buscar"
            placeholder="Café, colonia o bebida"
            value={text}
            onChange={(e) => onText(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-forest/60 focus:outline-none"
          />
        </label>
        <button
          type="button"
          aria-label={panelCount ? `Más filtros (${panelCount} activos)` : "Más filtros"}
          aria-expanded={showFilters}
          onClick={onToggleFilters}
          className={`relative flex size-12 shrink-0 items-center justify-center rounded-full shadow-soft ${
            showFilters || panelCount ? "bg-forest text-paper" : "bg-card text-ink"
          }`}
        >
          <SlidersIcon size={20} />
          {panelCount ? (
            <span className="absolute -right-0.5 -top-0.5 flex size-5 items-center justify-center rounded-full bg-clay text-xs font-extrabold text-clay-ink">
              {panelCount}
            </span>
          ) : null}
        </button>
        <Button variant="special" onClick={onLucky} className="hidden shrink-0 items-center gap-2 rounded-full lg:flex">
          <DiceIcon size={20} className={rolling ? "animate-roll" : undefined} />
          Suerte
        </Button>
      </div>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Filtros rápidos">
        {/* Va hasta el inicio: es el único que abre una hoja y su texto cambia. */}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={onHours}
          className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold transition ${
            hoursLabel ? "bg-forest text-paper" : "bg-card text-ink shadow-soft"
          }`}
        >
          <ClockIcon size={16} />
          {hoursLabel ?? HOURS_FILTER.label}
        </button>
        {quickFilters.map((f) => (
          <Chip key={f.id} active={active.has(f.id)} onClick={() => onToggle(f.id)}>
            {f.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}

export function FilterPanel({
  moreFilters,
  active,
  onToggle,
  maxKm,
  onMaxKm,
  canClear,
  onClear,
}: {
  moreFilters: FilterSpec[];
  active: Set<string>;
  onToggle: (id: string) => void;
  maxKm: number | null;
  onMaxKm: (km: number | null) => void;
  canClear: boolean;
  onClear: () => void;
}) {
  const groups = (["bebida", "amenidad"] as const).map((g) => ({ group: g, specs: moreFilters.filter((f) => f.group === g) }));
  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
      {groups.map(({ group, specs }) =>
        specs.length ? (
          <fieldset key={group}>
            <legend className="mb-2 font-semibold">{GROUP_LABELS[group]}</legend>
            <div className="flex flex-wrap gap-2">
              {specs.map((f) => (
                <Chip key={f.id} active={active.has(f.id)} onClick={() => onToggle(f.id)}>
                  {f.label}
                </Chip>
              ))}
            </div>
          </fieldset>
        ) : null,
      )}
      <fieldset>
        <legend className="mb-2 font-semibold">Distancia máxima</legend>
        <div className="flex flex-wrap gap-2">
          <Chip active={maxKm === null} onClick={() => onMaxKm(null)}>
            Cualquiera
          </Chip>
          {DISTANCE_OPTIONS_KM.map((d) => (
            <Chip key={d} active={maxKm === d} onClick={() => onMaxKm(d)}>
              {d} km
            </Chip>
          ))}
        </div>
      </fieldset>
      {canClear ? (
        <Button variant="ghost" onClick={onClear} className="self-start">
          Quitar filtros
        </Button>
      ) : null}
    </div>
  );
}
