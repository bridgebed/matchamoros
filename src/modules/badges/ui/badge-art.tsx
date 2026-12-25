import type { BadgeFrame, BadgeLook } from "../domain/badges";

const SEAL_POINTS = Array.from({ length: 48 }, (_, i) => {
  const angle = (i / 48) * 2 * Math.PI;
  const radius = i % 2 ? 47 : 41;
  return `${(50 + radius * Math.cos(angle)).toFixed(1)},${(50 + radius * Math.sin(angle)).toFixed(1)}`;
}).join(" ");

function Frame({ frame }: { frame: BadgeFrame }) {
  switch (frame) {
    case "circle":
      return <circle cx="50" cy="50" r="46" />;
    case "seal":
      return <polygon points={SEAL_POINTS} strokeLinejoin="round" />;
    case "tile":
      return <rect x="5" y="5" width="90" height="90" rx="14" />;
    case "stamp":
      return <rect x="10" y="6" width="80" height="88" rx="2" strokeWidth="6" strokeDasharray="0 8" strokeLinecap="round" />;
    case "none":
      return null;
  }
}

/** El dibujo de una insignia: su ilustración o emoji sobre el marco. Es decorativo: el nombre va aparte, en texto. */
export function BadgeArt({ look, imageUrl, earned, className = "size-20" }: { look: BadgeLook; imageUrl: string | null; earned: boolean; className?: string }) {
  const secret = !earned && look.locked === "secret";
  const silhouette = !earned && look.locked === "silhouette";
  return (
    <span
      aria-hidden
      data-cafe-color={look.color}
      className={`@container relative block shrink-0 ${className} ${earned ? "" : silhouette ? "opacity-60" : "opacity-55 grayscale"}`}
    >
      <svg viewBox="0 0 100 100" strokeWidth="3" className="absolute inset-0 size-full fill-leaf stroke-forest">
        <Frame frame={look.frame} />
      </svg>
      <span className={`absolute inset-0 flex items-center justify-center text-[42cqw] leading-none ${silhouette ? "brightness-0" : ""}`}>
        {secret ? (
          <span className="font-serif font-semibold text-forest">?</span>
        ) : imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- ya viene en su tamaño y servida por Supabase
          <img src={imageUrl} alt="" className={`object-contain ${look.frame === "none" ? "size-full" : "size-[70%]"}`} />
        ) : (
          look.emoji
        )}
      </span>
    </span>
  );
}
