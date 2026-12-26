import type { ReactNode } from "react";
import { GiftIcon } from "@/shared/ui/icons";
import { cardSlots, type CardColor, type CardStamp } from "../domain";
import { CardShadow, COLOR_STYLES, InkStamp, StampIcon } from "./card-art";
import { FlipCard } from "./flip-card";

export interface CardFace {
  name: string;
  color: CardColor;
  stamp: CardStamp;
  tagline: string | null;
  goal: number;
  midAt: number | null;
  stamps: number;
}

export interface CardBackSide {
  /** Con esto se recuerda qué sellos ya vio el cliente. */
  cafeId: string;
  owner: string;
  prizes: { at: number; label: string }[];
  terms: string[];
}

/**
 * La tarjeta de cartulina con sus sellos. `note` reemplaza la frase de la cafetería.
 * Con `back` es la del cliente: se voltea con el dedo y se ve caer el sello nuevo.
 * Las medidas van en `cqw`, para que se vea igual en cualquier ancho.
 */
export function LoyaltyCard({ card, note, back }: { card: CardFace; note?: ReactNode; back?: CardBackSide }) {
  const label = `${card.name}: ${card.stamps} de ${card.goal} sellos`;
  if (back) {
    return (
      <FlipCard
        label={label}
        cafeId={back.cafeId}
        stamps={card.stamps}
        tint={COLOR_STYLES[card.color].tint}
        front={<Front card={card} note={note} />}
        back={<Back card={card} side={back} />}
      />
    );
  }
  return (
    <section aria-label={label} className="relative mx-auto w-full max-w-md">
      <CardShadow />
      <div className="relative grid aspect-[1.586]">
        <Front card={card} note={note} />
      </div>
    </section>
  );
}

/** Cara de cartulina: grano, canto y, en la del cliente, el brillo que se mueve al ladearla. */
function Face({ color, className, children }: { color: CardColor; className?: string; children: ReactNode }) {
  return (
    <div
      className={`cartulina @container relative grid overflow-hidden rounded-[15px] backface-hidden [grid-area:1/1] ${COLOR_STYLES[color].card} ${className ?? ""}`}
    >
      <div className="relative flex flex-col px-[5.4cqw] pb-[4.6cqw] pt-[5.2cqw]">{children}</div>
      <div aria-hidden data-gloss className="pointer-events-none absolute inset-y-0 -left-full w-full bg-linear-105 from-transparent via-white/15 to-transparent" />
    </div>
  );
}

const isLight = (color: CardColor) => color === "clay" || color === "cream";
/** Letras hundidas en el papel. */
const pressed = (color: CardColor) =>
  isLight(color) ? "[text-shadow:0_1px_0_rgb(255_255_255/0.5),0_-1px_0_rgb(0_0_0/0.12)]" : "[text-shadow:0_1px_0_rgb(0_0_0/0.35),0_-1px_0_rgb(255_255_255/0.14)]";

function Front({ card, note }: { card: CardFace; note?: ReactNode }) {
  const { tint } = COLOR_STYLES[card.color];
  const columns = card.goal <= 4 ? card.goal : Math.ceil(card.goal / 2);
  const size = columns > 5 ? "13cqw" : columns > 4 ? "14.6cqw" : "15.8cqw";
  const tagline = note ?? card.tagline;
  const wear = Math.max(0, card.stamps / card.goal - 0.4) * 1.5;
  return (
    <Face color={card.color}>
      <div className="flex items-start justify-between gap-[3cqw]">
        <div className="min-w-0">
          <h2 className={`font-serif font-semibold leading-tight ${card.name.length > 18 ? "text-[5.6cqw]" : "text-[7.6cqw]"} ${pressed(card.color)}`}>{card.name}</h2>
          {tagline ? <p className="text-[3.7cqw] leading-snug">{tagline}</p> : null}
        </div>
        <span className="grid size-[11cqw] shrink-0 place-items-center rounded-full border-[0.45cqw] border-current">
          <StampIcon stamp={card.stamp} size="6.6cqw" />
        </span>
      </div>
      <ol aria-hidden className="mt-[2cqw] grid flex-1 content-evenly justify-items-center gap-x-[1.6cqw] gap-y-[3cqw]" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
        {cardSlots(card).map((slot) => (
          <li
            key={slot.number}
            data-slot={slot.number}
            style={{ width: size, height: size }}
            className={`relative grid place-items-center rounded-full bg-card text-[4cqw] font-extrabold text-ink shadow-[inset_0_1px_2px_rgb(0_0_0/0.24)] ${
              slot.prize ? "outline-[0.5cqw] outline-offset-[0.8cqw] outline-dashed" : ""
            } ${isLight(card.color) ? "outline-ink" : "outline-paper"}`}
          >
            {slot.filled ? (
              <InkStamp stamp={card.stamp} seed={slot.number * 100 + card.name.length} className={tint} />
            ) : slot.prize ? (
              <GiftIcon className="size-1/2 opacity-55" />
            ) : (
              <span className="opacity-45">{slot.number}</span>
            )}
          </li>
        ))}
      </ol>
      {/* La esquina se marca con el uso. */}
      <div
        aria-hidden
        style={{ opacity: wear }}
        className="pointer-events-none absolute bottom-0 right-0 size-[23cqw] bg-[linear-gradient(135deg,transparent_58.5%,rgb(255_255_255/0.45)_59.4%,rgb(0_0_0/0.18)_60.6%,rgb(255_255_255/0.09)_63%,transparent)]"
      />
    </Face>
  );
}

function Back({ card, side }: { card: CardFace; side: CardBackSide }) {
  return (
    <Face color={card.color} className="rotate-y-180">
      <p className={`font-serif text-[6cqw] font-semibold leading-tight ${pressed(card.color)}`}>{card.name}</p>
      <ul className="my-[2.4cqw] flex flex-col gap-[1.4cqw] text-[4.1cqw] leading-tight">
        {side.prizes.map((p) => (
          <li key={p.at}>
            <strong>Visita {p.at}:</strong> {p.label}
          </li>
        ))}
        {side.terms.length > 0 ? <li>{side.terms.join(" · ")}</li> : null}
      </ul>
      <p className="mt-auto flex -rotate-[0.4deg] items-baseline gap-[2.4cqw] rounded-[1.4cqw] bg-card px-[3cqw] pb-[0.8cqw] pt-[1.4cqw] text-ink shadow-[inset_0_1px_2px_rgb(0_0_0/0.2)]">
        <span className="shrink-0 text-[3.5cqw]">Esta tarjeta es de</span>
        <span className="min-w-0 -rotate-2 truncate pr-[2cqw] font-hand text-[8.6cqw] font-bold leading-none text-pen">{side.owner}</span>
      </p>
    </Face>
  );
}
