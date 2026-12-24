import type { ReactNode } from "react";
import { GiftIcon } from "@/shared/ui/icons";
import { cardSlots, type CardColor, type CardStamp } from "../domain";

/** `ink` es el mismo color del fondo, para dibujar encima de un sello lleno. */
export const COLOR_STYLES: Record<CardColor, { label: string; card: string; ink: string; swatch: string }> = {
  forest: { label: "Bosque", card: "bg-forest text-paper", ink: "text-forest", swatch: "bg-forest" },
  clay: { label: "Terracota", card: "bg-clay text-clay-ink", ink: "text-clay", swatch: "bg-clay" },
  sky: { label: "Cielo", card: "bg-event-ink text-paper", ink: "text-event-ink", swatch: "bg-event-ink" },
  bean: { label: "Grano", card: "bg-bean text-paper", ink: "text-bean", swatch: "bg-bean" },
  cream: { label: "Crema", card: "bg-cream text-ink", ink: "text-cream", swatch: "bg-cream" },
};

const STAMPS: Record<CardStamp, { label: string; shape: string; line?: string }> = {
  bean: { label: "Grano", shape: "M12 3c4 0 7 4 7 9s-3 9-7 9-7-4-7-9 3-9 7-9Z", line: "M12.5 4c-3.5 5 3.5 11 0 16" },
  heart: { label: "Corazón", shape: "M12 21 3.5 12.5a5 5 0 0 1 8.5-6 5 5 0 0 1 8.5 6Z" },
  leaf: { label: "Hoja", shape: "M5 19C4 10 10 4 20 4c0 10-6 16-15 15Z", line: "M5 19 14 10" },
  cup: { label: "Taza", shape: "M4 7h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM17 8h1.5a3 3 0 0 1 0 6H17v-2h1.5a1 1 0 0 0 0-2H17Z" },
};

export const STAMP_OPTIONS = Object.entries(STAMPS).map(([value, { label }]) => ({ value: value as CardStamp, label }));

/** La línea del dibujo se recorta de la figura, así funciona sobre cualquier color. */
export function StampIcon({ stamp, size = 28, className }: { stamp: CardStamp; size?: number; className?: string }) {
  const { shape, line } = STAMPS[stamp];
  const maskId = `sello-${stamp}`;
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" className={className}>
      {line ? (
        <mask id={maskId}>
          <path d={shape} fill="white" />
          <path d={line} fill="none" stroke="black" strokeWidth="1.8" strokeLinecap="round" />
        </mask>
      ) : null}
      <path d={shape} fill="currentColor" mask={line ? `url(#${maskId})` : undefined} />
    </svg>
  );
}

const TILT = ["-rotate-6", "rotate-3", "-rotate-3", "rotate-6"];

export interface CardFace {
  name: string;
  color: CardColor;
  stamp: CardStamp;
  tagline: string | null;
  goal: number;
  midAt: number | null;
  stamps: number;
}

/** La tarjeta con sus sellos. `note` reemplaza la frase de la cafetería. */
export function LoyaltyCard({ card, note }: { card: CardFace; note?: ReactNode }) {
  const colors = COLOR_STYLES[card.color];
  return (
    <section
      aria-label={`${card.name}: ${card.stamps} de ${card.goal} sellos`}
      className={`flex flex-col gap-4 rounded-[1.75rem] px-5 py-5 shadow-[0_8px_24px_rgb(47_69_53/0.18)] ${colors.card}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl font-semibold leading-tight">{card.name}</h2>
          {(note ?? card.tagline) ? <p className="mt-1 text-sm">{note ?? card.tagline}</p> : null}
        </div>
        <p className="shrink-0 whitespace-nowrap pt-1 font-extrabold">
          {card.stamps} de {card.goal}
        </p>
      </div>
      <ol aria-hidden className="grid grid-cols-4 justify-items-center gap-3">
        {cardSlots(card).map((slot) => (
          <li
            key={slot.number}
            className={`flex size-14 items-center justify-center rounded-full border-2 border-current ${
              slot.filled ? `bg-current ${TILT[slot.number % TILT.length]}` : "border-dashed"
            }`}
          >
            {slot.filled ? (
              <StampIcon stamp={card.stamp} size={32} className={colors.ink} />
            ) : slot.prize ? (
              <GiftIcon size={24} />
            ) : (
              <span className="text-sm font-extrabold">{slot.number}</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
