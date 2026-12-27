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
  const kind = today ? KIND_COLORS[today.happening.kind.color] : null;
  return (
    <li className={`cartulina relative rounded-2xl bg-card shadow-[0_8px_18px_rgb(47_69_53/0.13)] transition-shadow ${selected ? "ring-2 ring-forest" : ""}`}>
      <CafeLink
        cafe={cafe}
        onClick={() => rememberDirectoryPlace(cafe.slug)}
        className="relative flex flex-col rounded-2xl focus-visible:outline-2 focus-visible:outline-forest"
      >
        <span className={`flex gap-3 p-3 ${photo ? "flex-col" : "items-center"}`}>
          {photo ? (
            // Foto impresa, pegada con cinta. Unas quedan chuecas para un lado y otras para el otro.
            <span className={`relative bg-white p-1.5 pb-2 shadow-[0_1px_4px_rgb(47_69_53/0.28)] ${cafe.name.length % 2 ? "rotate-[0.7deg]" : "-rotate-[0.7deg]"}`}>
              <Photo src={photo.url} sizes="(min-width: 1024px) 416px, 60vw" className="h-36 w-full object-cover" />
              <span aria-hidden className="cinta absolute -top-2.5 left-1/2 h-5.5 w-18 -translate-x-1/2 -rotate-2" />
            </span>
          ) : (
            <NoPhoto cafe={cafe} className="size-18" />
          )}
          <span className={`flex min-w-0 flex-1 flex-col gap-1.5 ${photo ? "pl-1 pr-26" : "pr-20"}`}>
            <span className="font-serif text-lg font-semibold leading-tight">{cafe.name}</span>
            <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-forest">
              <span
                className={`text-xs font-extrabold ${
                  state === "open" ? "tinta -rotate-3 rounded-md border-2 border-matcha px-2 py-px text-matcha" : "rounded-full bg-cream px-2.5 py-0.5 text-forest"
                }`}
              >
                {OPEN_STATE_LABELS[state]}
              </span>
              {meta}
            </span>
          </span>
        </span>
        {today && kind ? (
          <span className={`cupon relative block rounded-b-2xl border-t-2 border-dashed border-paper px-4 py-2.5 text-sm font-bold ${kind.fill} ${kind.ink}`}>
            <span className="block truncate">
              <NamedIcon icon={today.happening.kind.icon} size={16} className="mr-1 inline-block align-[-3px]" /> Hoy: {today.happening.title}
            </span>
          </span>
        ) : null}
      </CafeLink>
      <button
        type="button"
        onClick={onShowOnMap}
        aria-label={`Ver ${cafe.name} en el mapa, a ${formatDistance(distanceKm)}`}
        // Va a la derecha de los datos: con foto, justo debajo de ella (cambia `top` si cambia su alto).
        className={`absolute right-4 flex min-h-10 items-center gap-1 rounded-full bg-paper px-3 text-sm font-extrabold text-forest ${
          photo ? "top-47" : "top-7"
        }`}
      >
        <PinIcon size={15} />
        {formatDistance(distanceKm)}
      </button>
    </li>
  );
}
