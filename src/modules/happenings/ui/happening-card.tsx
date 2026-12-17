import type { LocalMoment } from "@/modules/cafes/domain";
import { describeWhen, type ScheduledHappening } from "../domain/schedule";
import { HAPPENING_KIND_ICONS, HAPPENING_KIND_LABELS } from "../domain/schemas";

const mxn = (n: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n);

/** Tarjeta pública de un evento/promo/temporada (ficha y diario la comparten: DRY). */
export function HappeningCard({ item: { happening: h, status }, now }: { item: ScheduledHappening; now: LocalMoment }) {
  return (
    <article className="rounded-2xl border border-latte bg-white/70 p-3">
      <p className="flex items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-coffee">
          {HAPPENING_KIND_ICONS[h.kind]} {HAPPENING_KIND_LABELS[h.kind]}
        </span>
        {status.state === "now" ? (
          <span className="rounded-full bg-matcha/15 px-2 py-0.5 font-semibold text-matcha">Ahora</span>
        ) : status.state === "today" ? (
          <span className="rounded-full bg-cream px-2 py-0.5 font-semibold text-espresso">Hoy</span>
        ) : null}
      </p>
      <h4 className="mt-1 font-serif text-lg leading-tight">{h.title}</h4>
      <p className="text-sm text-coffee">{describeWhen(h, status, now)}</p>
      {h.priceMxn !== null ? <p className="text-sm font-semibold">{mxn(h.priceMxn)}</p> : null}
      {h.description ? <p className="mt-1 whitespace-pre-line text-sm">{h.description}</p> : null}
      {h.link ? (
        <a href={h.link} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-semibold text-coffee underline">
          Más información
        </a>
      ) : null}
    </article>
  );
}
