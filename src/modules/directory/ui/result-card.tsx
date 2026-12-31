import type { LocalMoment } from "@/modules/cafes/domain";
import { KIND_COLORS } from "@/modules/happenings";
import { scheduleHappenings } from "@/modules/happenings/domain";
import { priceLevelLabel } from "@/shared/lib/money";
import { PinIcon } from "@/shared/ui/icons";
import { NamedIcon } from "@/shared/ui/named-icon";
import { Photo } from "@/shared/ui/photo";
import { formatDistance } from "../domain/geo";
import type { DirectoryResult } from "../domain/query";
import { OPEN_STATE_LABELS, openState } from "../domain/status";
import { CafeLink } from "./cafe-link";
import { NoPhoto } from "./no-photo";
import { rememberDirectoryPlace } from "./return-place";

/** Cafetería en la lista del directorio, como boleto: el cuerpo abre la ficha y el talón, el mapa. */
export function ResultCard({
  result: { cafe, distanceKm },
  now,
  hoursNote,
  selected,
  onShowOnMap,
}: {
  result: DirectoryResult;
  now: LocalMoment;
  /** Su horario del día que se está filtrando. */
  hoursNote: string | null;
  selected: boolean;
  onShowOnMap: () => void;
}) {
  const state = openState(cafe, now);
  const photo = cafe.photos[0];
  const today = scheduleHappenings(cafe.happenings, now, 0)[0];
  const meta = [cafe.neighborhood, priceLevelLabel(cafe.priceLevel)].filter(Boolean).join(" · ");
  const [distance, unit] = formatDistance(distanceKm).split(" ");
  return (
    <li className={`flex rounded-2xl shadow-[0_8px_18px_rgb(47_69_53/0.13)] transition-shadow ${selected ? "ring-2 ring-forest" : ""}`}>
      <CafeLink
        cafe={cafe}
        onClick={() => rememberDirectoryPlace(cafe.slug)}
        className="cartulina talon-izq relative flex min-h-34 min-w-0 flex-1 rounded-l-2xl bg-card focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-forest"
      >
        <span className="relative w-24 shrink-0 overflow-hidden rounded-l-2xl sm:w-28">
          {photo ? (
            // Se pide más grande de lo que se ve porque es la que crece hasta ser la portada de la ficha.
            <Photo src={photo.url} sizes="240px" className="absolute inset-0 size-full object-cover" />
          ) : (
            <NoPhoto cafe={cafe} className="absolute inset-0 rounded-none" />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col items-start justify-center gap-1.5 py-3.5 pl-3.5 pr-3 text-sm text-forest">
          <span className="max-w-full wrap-break-word font-serif text-lg font-semibold leading-tight text-ink">{cafe.name}</span>
          <span
            className={`text-xs font-extrabold ${
              state === "open" ? "tinta -rotate-3 rounded-md border-2 border-matcha px-2 py-px text-matcha" : "rounded-full bg-cream px-2.5 py-0.5"
            }`}
          >
            {OPEN_STATE_LABELS[state]}
          </span>
          {hoursNote ? <span className="font-bold">{hoursNote}</span> : null}
          {meta ? <span>{meta}</span> : null}
          {today ? (
            <span className={`line-clamp-2 font-bold ${KIND_COLORS[today.happening.kind.color].ink}`}>
              <NamedIcon icon={today.happening.kind.icon} size={16} className="mr-1 inline-block align-[-3px]" />
              Hoy: {today.happening.title}
            </span>
          ) : null}
        </span>
      </CafeLink>
      <button
        type="button"
        onClick={onShowOnMap}
        aria-label={`Ver ${cafe.name} en el mapa, a ${distance} ${unit}`}
        className="cartulina talon-der relative flex w-19 shrink-0 flex-col items-center justify-center gap-0.5 rounded-r-2xl border-l-2 border-dashed border-paper/60 bg-forest text-sm font-extrabold leading-tight text-paper focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-paper"
      >
        <PinIcon size={18} />
        <span className="font-serif text-2xl font-semibold leading-none">{distance}</span>
        {unit}
      </button>
    </li>
  );
}
