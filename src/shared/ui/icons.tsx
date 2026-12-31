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

export const UserIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 20c1-4 4-6 8-6s7 2 8 6" />
  </Stroke>
);

export const SearchIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </Stroke>
);

export const ClockIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 8v4l3 2" />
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

/** Grano de un solo color, para sellos sobre cualquier fondo. */
export const SealBeanIcon = (p: IconProps) => (
  <Stroke {...p}>
    <ellipse cx="12" cy="12" rx="6" ry="8.5" transform="rotate(30 12 12)" />
    <path d="M14.5 5.5c-4 3-1 10-5 13" />
  </Stroke>
);

export const CupIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z" />
    <path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3" />
  </Stroke>
);

export const CheckIcon = (p: IconProps) => (
  <Stroke strokeWidth={2.4} {...p}>
    <path d="m5 12 5 5 9-10" />
  </Stroke>
);

export const CloseIcon = (p: IconProps) => (
  <Stroke strokeWidth={2.4} {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Stroke>
);

export const StarIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" />
  </Stroke>
);

export const MoreIcon = (p: IconProps) => (
  <Stroke strokeWidth={3} {...p}>
    <path d="M12 5h.01M12 12h.01M12 19h.01" />
  </Stroke>
);

export const PencilIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="m4 20 1-4L16 5l3 3L8 19ZM14 7l3 3" />
  </Stroke>
);

export const TrashIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  </Stroke>
);

export const DirectionsIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M3 11 21 3l-8 18-2-8Z" />
  </Stroke>
);

export const InstagramIcon = (p: IconProps) => (
  <Stroke {...p}>
    <rect x="4" y="4" width="16" height="16" rx="5" />
    <circle cx="12" cy="12" r="3.5" />
    <circle cx="17" cy="7" r=".8" fill="currentColor" />
  </Stroke>
);

export const PhoneIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
  </Stroke>
);

export const ShareIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="6" r="2.5" />
    <circle cx="18" cy="18" r="2.5" />
    <path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6" />
  </Stroke>
);

export const DownloadIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
  </Stroke>
);

export const GlobeIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
  </Stroke>
);

export const EyeIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </Stroke>
);

/* Íconos de eventos, promos y temporada. */

export const MusicIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M9 18V5l11-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="17" cy="16" r="3" />
  </Stroke>
);

export const TagIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M3 12V4h8l10 10-8 8Z" />
    <circle cx="7.5" cy="8.5" r="1.5" />
  </Stroke>
);

export const LeafIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15Z" />
    <path d="M5 19 14 10" />
  </Stroke>
);

/* Íconos de atributos de cafetería (amenidades, pago, ambiente). */

export const WifiIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" />
    <circle cx="12" cy="19.5" r="1" fill="currentColor" />
  </Stroke>
);

export const PlugIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0ZM12 18v4" />
  </Stroke>
);

export const LaptopIcon = (p: IconProps) => (
  <Stroke {...p}>
    <rect x="4" y="5" width="16" height="11" rx="2" />
    <path d="M2 19h20" />
  </Stroke>
);

export const SunIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" />
  </Stroke>
);

export const BoardGameIcon = (p: IconProps) => (
  <Stroke {...p}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <circle cx="9" cy="9" r="1" fill="currentColor" />
    <circle cx="15" cy="15" r="1" fill="currentColor" />
    <circle cx="15" cy="9" r="1" fill="currentColor" />
    <circle cx="9" cy="15" r="1" fill="currentColor" />
  </Stroke>
);

export const PawIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="6" cy="10" r="2" />
    <circle cx="18" cy="10" r="2" />
    <circle cx="9" cy="5" r="2" />
    <circle cx="15" cy="5" r="2" />
    <path d="M12 12c-3 0-5 3-5 5.5 0 2 2 2.5 5 2.5s5-.5 5-2.5C17 15 15 12 12 12Z" />
  </Stroke>
);

export const CardIcon = (p: IconProps) => (
  <Stroke {...p}>
    <rect x="3" y="6" width="18" height="12" rx="2" />
    <path d="M3 10h18" />
  </Stroke>
);

export const CarIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M5 17h14v-5l-2-5H7l-2 5Z" />
    <circle cx="8" cy="17" r="1.5" />
    <circle cx="16" cy="17" r="1.5" />
  </Stroke>
);

export const WheelchairIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="11" cy="4" r="1.5" />
    <path d="M11 7v6h5l2 5M11 10h4M8 11a5 5 0 1 0 7 6" />
  </Stroke>
);

export const VolumeIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M4 10v4h4l5 4V6L8 10Z" />
    <path d="M16.5 9a4 4 0 0 1 0 6" />
  </Stroke>
);

/* Íconos de la tarjeta de cliente frecuente. */

export const GiftIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M4 11h16v9H4ZM3 7h18v4H3ZM12 7v13M12 7C10 3 6 3 6 5.5 6 7 9 7 12 7ZM12 7c2-4 6-4 6-1.5C18 7 15 7 12 7Z" />
  </Stroke>
);

export const TicketIcon = (p: IconProps) => (
  <Stroke {...p}>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="M3 10h18M7 15h4" />
  </Stroke>
);

export const QrIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h2v2M20 14v6h-6" />
  </Stroke>
);

export const AlertIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M12 4 2.5 20h19ZM12 10v4M12 17h.01" />
  </Stroke>
);
