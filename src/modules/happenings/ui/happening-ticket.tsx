import type { ReactNode } from "react";
import type { LocalMoment } from "@/modules/cafes/domain";
import { formatMxn } from "@/shared/lib/money";
import { NamedIcon } from "@/shared/ui/named-icon";
import { describeRule, formatShortDate, happeningStatus, whenLabel } from "../domain/schedule";
import type { Happening } from "../domain/schemas";
import { KIND_COLORS } from "./kind-style";

/** Que "6:00" y "p.m." no queden en renglones distintos. */
const noWrapTime = (text: string) => text.replace(/ ([ap]\.m\.)/g, "\u00a0$1");

/**
 * Evento, promo o temporada como boleto: talón de color con su ícono y perforación.
 * Es el mismo en la ficha pública, en la lista del diario y en la vista previa (DRY).
 * `onSelect` hace que tocar el boleto lo abra; `aside` va a la derecha (p. ej. un interruptor).
 */
export function HappeningTicket({
  happening: h,
  now,
  onSelect,
  aside,
  muted = false,
}: {
  happening: Happening;
  now: LocalMoment;
  onSelect?: () => void;
  aside?: ReactNode;
  muted?: boolean;
}) {
  const { fill, ink } = KIND_COLORS[h.kind.color];
  const status = happeningStatus(h, now);
  const rule = status ? describeRule(h) : `Terminó${h.endsOn ? ` el ${formatShortDate(h.endsOn)}` : ""}`;
  const hasDetails = !onSelect && (h.description !== null || h.link !== null);

  return (
    <article className="relative flex w-full overflow-hidden rounded-3xl bg-card shadow-soft">
      <span aria-hidden className={`flex w-14 shrink-0 items-center justify-center border-r-2 border-dashed border-paper ${fill} ${ink} ${muted ? "opacity-60" : ""}`}>
        <NamedIcon icon={h.kind.icon} size={24} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 px-3.5 py-3">
        <p className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
          <span className={ink}>{h.kind.label}</span>
          {status ? (
            <span className={`rounded-full px-2 py-0.5 text-ink ${status.state === "now" ? "bg-leaf" : "bg-cream"}`}>{whenLabel(status, now)}</span>
          ) : null}
        </p>
        <h3 className="font-serif text-lg font-semibold leading-tight">
          {onSelect ? (
            <button type="button" onClick={onSelect} className="text-left after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-forest">
              {h.title}
            </button>
          ) : (
            h.title
          )}
        </h3>
        <p className="text-sm">{[noWrapTime(rule), h.priceMxn !== null ? formatMxn(h.priceMxn) : null].filter(Boolean).join(" · ")}</p>
        {hasDetails ? (
          <details className="text-sm">
            <summary className="inline-flex min-h-8 cursor-pointer items-center font-extrabold text-forest underline">Ver detalles</summary>
            {h.description ? <p className="whitespace-pre-line">{h.description}</p> : null}
            {h.link ? (
              <a href={h.link} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-8 items-center font-extrabold text-forest underline">
                Más información
              </a>
            ) : null}
          </details>
        ) : null}
      </div>
      {/* Encima del área que abre el boleto, para poder tocarlo aparte. */}
      {aside ? <div className="relative z-10 flex shrink-0 items-center pr-2">{aside}</div> : null}
    </article>
  );
}
