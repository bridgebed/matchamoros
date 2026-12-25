import { BeanIcon } from "@/shared/ui/icons";
import { hasScheduleToday, isOpenAtMoment, type LocalMoment, type OpeningShift, type SpecialDay } from "../domain/hours";
import type { CafeStatus } from "../data/cafe-repository";

const PRICE = ["", "$", "$$", "$$$", "$$$$"];

/** Tarjeta igual a la del directorio, para ver cómo la verá la gente. */
export function CafePreviewCard({
  name,
  neighborhood,
  priceLevel,
  status,
  hours,
  specialDays,
  photoUrl,
  now,
}: {
  name: string;
  neighborhood: string | null;
  priceLevel: number | null;
  status: CafeStatus;
  hours: OpeningShift[];
  specialDays: SpecialDay[];
  photoUrl: string | null;
  now: LocalMoment;
}) {
  const badge =
    status === "closed"
      ? "Cerró"
      : status === "temporarily_closed"
        ? "Cerrado temporalmente"
        : isOpenAtMoment(hours, now, specialDays)
          ? "Abierto ahora"
          : hasScheduleToday(hours, specialDays, now)
            ? "Cerrado ahora"
            : "Sin horario";
  const open = badge === "Abierto ahora";
  const meta = [neighborhood, priceLevel ? PRICE[priceLevel] : null].filter(Boolean).join(" · ");

  return (
    <section aria-label="Así se verá en el directorio" className="rounded-3xl bg-leaf p-3.5">
      <p className="mb-2.5 text-sm font-extrabold">Así se verá en el directorio</p>
      <div className="flex items-center gap-3 rounded-2xl bg-card p-2.5">
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- ya viene comprimida y servida por Supabase
          <img src={photoUrl} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
        ) : (
          <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-leaf">
            <BeanIcon size={18} />
          </span>
        )}
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate font-serif text-lg font-semibold leading-tight">{name}</span>
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-forest">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${open ? "bg-leaf text-ink" : "bg-cream text-forest"}`}>
              {badge}
            </span>
            {meta}
          </span>
        </span>
      </div>
    </section>
  );
}
