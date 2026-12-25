import type { LocalMoment } from "@/modules/cafes/domain";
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

/** Tarjeta de una cafetería en la lista del directorio. */
export function ResultCard({
  result: { cafe, distanceKm },
  now,
  selected,
  onShowOnMap,
}: {
  result: DirectoryResult;
  now: LocalMoment;
  selected: boolean;
  onShowOnMap: () => void;
}) {
  const state = openState(cafe, now);
  const photo = cafe.photos[0];
  const today = scheduleHappenings(cafe.happenings, now, 0)[0];
  const meta = [cafe.neighborhood, priceLevelLabel(cafe.priceLevel)].filter(Boolean).join(" · ");
  return (
    <li className={`relative rounded-3xl bg-card p-2 shadow-soft transition-shadow ${selected ? "ring-2 ring-forest" : ""}`}>
      <CafeLink
        cafe={cafe}
        onClick={() => rememberDirectoryPlace(cafe.slug)}
        className={`flex gap-3 ${photo ? "flex-col" : "items-center"} rounded-2xl focus-visible:outline-2 focus-visible:outline-forest`}
      >
        {photo ? (
          <Photo src={photo.url} sizes="(min-width: 1024px) 416px, 60vw" className="h-36 w-full rounded-2xl object-cover" />
        ) : (
          <NoPhoto cafe={cafe} className="size-18" />
        )}
        <span className={`flex min-w-0 flex-1 flex-col gap-1 ${photo ? "px-2 pb-2" : "pr-20"}`}>
          <span className="font-serif text-lg font-semibold leading-tight">{cafe.name}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-forest">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${state === "open" ? "bg-leaf text-ink" : "bg-cream text-forest"}`}
            >
              {OPEN_STATE_LABELS[state]}
            </span>
            {meta}
          </span>
          {today ? (
            <span className="truncate text-sm font-semibold text-matcha">
              <NamedIcon icon={today.happening.kind.icon} size={16} className="mr-1 inline-block align-[-3px]" /> Hoy: {today.happening.title}
            </span>
          ) : null}
        </span>
      </CafeLink>
      <button
        type="button"
        onClick={onShowOnMap}
        aria-label={`Ver ${cafe.name} en el mapa, a ${formatDistance(distanceKm)}`}
        className={`absolute right-3 flex min-h-10 items-center gap-1 rounded-full bg-paper px-3 text-sm font-extrabold text-forest ${
          photo ? "top-3 shadow-soft" : "top-1/2 -translate-y-1/2"
        }`}
      >
        <PinIcon size={15} />
        {formatDistance(distanceKm)}
      </button>
    </li>
  );
}
