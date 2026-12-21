import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

/** Íconos de trazo, del mismo grosor y esquinas redondas que el logo. */
function Stroke({ size = 22, children, ...props }: IconProps) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {children}
    </svg>
  );
}

export const HomeIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M4 11 12 4l8 7v9H4Z" />
  </Stroke>
);

export const PinIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12Z" />
    <circle cx="12" cy="9" r="2.5" />
  </Stroke>
);

export const BookIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3Z" />
    <path d="M5 17a3 3 0 0 1 3-3h11" />
  </Stroke>
);

export const SearchIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </Stroke>
);

export const PlusIcon = (p: IconProps) => (
  <Stroke strokeWidth={2.5} {...p}>
    <path d="M12 5v14M5 12h14" />
  </Stroke>
);

export const BackIcon = (p: IconProps) => (
  <Stroke strokeWidth={2.4} {...p}>
    <path d="m15 5-7 7 7 7" />
  </Stroke>
);

export const DiceIcon = (p: IconProps) => (
  <Stroke {...p}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    <circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" />
  </Stroke>
);

export const CompassIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m15.5 8.5-2 5-5 2 2-5Z" />
  </Stroke>
);

export const MapIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
    <path d="M9 4v14M15 6v14" />
  </Stroke>
);

export const ListIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
  </Stroke>
);

export const SlidersIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </Stroke>
);

export const CrosshairIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    <circle cx="12" cy="12" r="6" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" />
  </Stroke>
);

export const ChevronIcon = (p: IconProps) => (
  <Stroke strokeWidth={2.4} {...p}>
    <path d="m9 5 7 7-7 7" />
  </Stroke>
);

/** Corazón del logo, relleno. */
export const HeartIcon = ({ size = 22, ...p }: IconProps) => (
  <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...p}>
    <path d="M12 21 3.5 12.5a5 5 0 0 1 8.5-6 5 5 0 0 1 8.5 6Z" />
  </svg>
);

/** Grano de café; `filled` en falso lo dibuja apagado. */
export const BeanIcon = ({ size = 14, filled = true, ...p }: IconProps & { filled?: boolean }) => (
  <svg aria-hidden width={size} height={Math.round(size * 1.3)} viewBox="0 0 14 18" {...p}>
    <ellipse cx="7" cy="9" rx="6" ry="8" className={filled ? "fill-bean" : "fill-latte"} />
    <path d="M7 2c-3 4 3 10 0 14" className="stroke-paper" strokeWidth="1.4" fill="none" />
  </svg>
);
