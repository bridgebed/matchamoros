import { useId } from "react";
import type { CardColor, CardStamp } from "../domain";

/** `tint` es la tinta del sello: contrasta con el color de la tarjeta, como un sello de goma de verdad. */
export const COLOR_STYLES: Record<CardColor, { label: string; card: string; tint: string; swatch: string }> = {
  forest: { label: "Bosque", card: "bg-forest text-paper", tint: "text-clay-deep", swatch: "bg-forest" },
  clay: { label: "Terracota", card: "bg-clay text-clay-ink", tint: "text-ink", swatch: "bg-clay" },
  sky: { label: "Cielo", card: "bg-event-ink text-paper", tint: "text-bean", swatch: "bg-event-ink" },
  bean: { label: "Grano", card: "bg-bean text-paper", tint: "text-forest", swatch: "bg-bean" },
  cream: { label: "Crema", card: "bg-cream text-ink", tint: "text-bean", swatch: "bg-cream" },
};

const STAMPS: Record<CardStamp, { label: string; shape: string; line?: string }> = {
  bean: { label: "Grano", shape: "M12 3c4 0 7 4 7 9s-3 9-7 9-7-4-7-9 3-9 7-9Z", line: "M12.5 4c-3.5 5 3.5 11 0 16" },
  heart: { label: "Corazón", shape: "M12 21 3.5 12.5a5 5 0 0 1 8.5-6 5 5 0 0 1 8.5 6Z" },
  leaf: { label: "Hoja", shape: "M5 19C4 10 10 4 20 4c0 10-6 16-15 15Z", line: "M5 19 14 10" },
  cup: { label: "Taza", shape: "M4 7h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM17 8h1.5a3 3 0 0 1 0 6H17v-2h1.5a1 1 0 0 0 0-2H17Z" },
};

export const STAMP_OPTIONS = Object.entries(STAMPS).map(([value, { label }]) => ({ value: value as CardStamp, label }));

/** La línea del dibujo se recorta de la figura, así funciona sobre cualquier color. */
function StampShape({ stamp }: { stamp: CardStamp }) {
  const { shape, line } = STAMPS[stamp];
  const maskId = useId();
  return (
    <>
      {line ? (
        <mask id={maskId}>
          <path d={shape} fill="white" />
          <path d={line} fill="none" stroke="black" strokeWidth="1.8" strokeLinecap="round" />
        </mask>
      ) : null}
      <path d={shape} fill="currentColor" mask={line ? `url(#${maskId})` : undefined} />
    </>
  );
}

export function StampIcon({ stamp, size = 28, className }: { stamp: CardStamp; size?: number | string; className?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" className={className}>
      <StampShape stamp={stamp} />
    </svg>
  );
}

/** Número entre 0 y 1, siempre el mismo para la misma entrada: el sello no cambia de lugar al recargar. */
function steady(seed: number, salt: number): number {
  let h = Math.imul(seed * 31 + salt + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32;
}

/** Sello de tinta: chueco, con orillas mordidas y zonas donde casi no pintó. `seed` hace distinto a cada uno. */
export function InkStamp({ stamp, seed, className }: { stamp: CardStamp; seed: number; className?: string }) {
  const filterId = useId();
  const off = (salt: number) => Math.round((steady(seed, salt) - 0.5) * 11);
  return (
    <svg
      aria-hidden
      viewBox="0 0 60 60"
      className={`absolute inset-[2%] size-[96%] ${className ?? ""}`}
      style={{
        transform: `translate(${off(1)}%, ${off(2)}%) rotate(${Math.round((steady(seed, 3) - 0.5) * 44)}deg)`,
        opacity: 0.8 + Math.round(steady(seed, 4) * 17) / 100,
      }}
    >
      <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves={3} seed={Math.floor(steady(seed, 5) * 90)} result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.5" result="edges" />
        <feColorMatrix in="noise" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -5 0 0 0 4.15" result="gaps" />
        <feComposite in="edges" in2="gaps" operator="in" />
      </filter>
      <g filter={`url(#${filterId})`}>
        <circle cx="30" cy="30" r="26" fill="none" stroke="currentColor" strokeWidth="3" />
        <circle cx="30" cy="30" r="22" fill="none" stroke="currentColor" strokeWidth="1" />
        <g transform="translate(13.5 13.5) scale(1.375)">
          <StampShape stamp={stamp} />
        </g>
      </g>
    </svg>
  );
}

/** Sello de goma visto de lado; la base toma el color de la tinta. */
export function RubberStamp({ className }: { className?: string }) {
  const wood = useId();
  return (
    <svg aria-hidden viewBox="0 0 74 118" className={className}>
      <linearGradient id={wood} x1="0" x2="1">
        <stop stopColor="#8a5a35" />
        <stop offset=".35" stopColor="#d3a271" />
        <stop offset="1" stopColor="#7a4a29" />
      </linearGradient>
      <path d="M37 2c12 0 17 9 17 18 0 11-9 17-9 30v26H29V50c0-13-9-19-9-30C20 11 25 2 37 2Z" fill={`url(#${wood})`} />
      <path d="M12 76h50a7 7 0 0 1 7 7v19H5V83a7 7 0 0 1 7-7Z" fill={`url(#${wood})`} />
      <path d="M5 90h64" stroke="#5b341b" strokeOpacity=".45" strokeWidth="2" />
      <rect x="8" y="102" width="58" height="9" rx="2" fill="currentColor" />
    </svg>
  );
}

export function CardShadow() {
  return (
    <>
      <div aria-hidden className="absolute inset-x-[3%] -bottom-[6%] top-[10%] rounded-3xl bg-ink opacity-35 blur-[15px]" />
      <div aria-hidden className="absolute inset-x-[1%] -bottom-[1.5%] top-[3%] rounded-2xl bg-ink opacity-30 blur-xs" />
    </>
  );
}
