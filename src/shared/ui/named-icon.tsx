import type { ComponentType, SVGProps } from "react";
import {
  BoardGameIcon,
  BookIcon,
  CardIcon,
  CarIcon,
  HeartIcon,
  LaptopIcon,
  LeafIcon,
  MusicIcon,
  PawIcon,
  PlugIcon,
  StarIcon,
  SunIcon,
  TagIcon,
  VolumeIcon,
  WheelchairIcon,
  WifiIcon,
} from "./icons";

type Icon = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

/** Íconos que se pueden elegir en los catálogos, por el nombre que se guarda en la columna `icon`. */
const ICONS: Record<string, { label: string; Icon: Icon }> = {
  wifi: { label: "Wifi", Icon: WifiIcon },
  plug: { label: "Enchufe", Icon: PlugIcon },
  laptop: { label: "Computadora", Icon: LaptopIcon },
  sun: { label: "Sol", Icon: SunIcon },
  dice: { label: "Juego", Icon: BoardGameIcon },
  paw: { label: "Huella", Icon: PawIcon },
  card: { label: "Tarjeta", Icon: CardIcon },
  car: { label: "Coche", Icon: CarIcon },
  wheelchair: { label: "Silla de ruedas", Icon: WheelchairIcon },
  volume: { label: "Sonido", Icon: VolumeIcon },
  music: { label: "Música", Icon: MusicIcon },
  book: { label: "Libro", Icon: BookIcon },
  tag: { label: "Etiqueta", Icon: TagIcon },
  leaf: { label: "Hoja", Icon: LeafIcon },
  heart: { label: "Corazón", Icon: HeartIcon },
  star: { label: "Estrella", Icon: StarIcon },
};

export const ICON_OPTIONS = Object.entries(ICONS).map(([value, { label }]) => ({ value, label }));

/** Sin ícono, o con uno desconocido, no pinta nada. */
export function NamedIcon({ icon, size = 20, className }: { icon: string | null; size?: number; className?: string }) {
  const Icon = icon ? ICONS[icon]?.Icon : undefined;
  return Icon ? <Icon size={size} className={className} /> : null;
}
