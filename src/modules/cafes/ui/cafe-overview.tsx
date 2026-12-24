import { BeanIcon } from "@/shared/ui/icons";
import { hasScheduleToday, isOpenAtMoment, type LocalMoment, type OpeningShift, type SpecialDay } from "../domain/hours";
import type { ProfileProgress } from "../domain/profile";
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

/** Barra de avance de la ficha y lo que conviene llenar después. */
export function ProfileProgressCard({ progress }: { progress: ProfileProgress }) {
  return (
    <section className="flex flex-col gap-2.5 rounded-3xl bg-card p-4 shadow-soft">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-xl font-semibold">{progress.title}</h2>
        <p className="shrink-0 text-sm font-extrabold">
          {progress.done} de {progress.total}
        </p>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.done}
        aria-label="Avance de la ficha"
        className="flex gap-1.5"
      >
        {Array.from({ length: progress.total }, (_, i) => (
          <span key={i} className={`h-2.5 flex-1 rounded-full ${i < progress.done ? "bg-forest" : "bg-cream"}`} />
        ))}
      </div>
      <p className="text-sm">{progress.hint}</p>
    </section>
  );
}
