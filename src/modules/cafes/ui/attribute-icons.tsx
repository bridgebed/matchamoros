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
  VolumeIcon,
  WheelchairIcon,
  WifiIcon,
} from "@/shared/ui/icons";

type Icon = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

/** Íconos que puede llevar una característica, por el nombre que se guarda en `attribute_definitions.icon`. */
const ATTRIBUTE_ICONS: Record<string, { label: string; Icon: Icon }> = {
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
  leaf: { label: "Hoja", Icon: LeafIcon },
  heart: { label: "Corazón", Icon: HeartIcon },
  star: { label: "Estrella", Icon: StarIcon },
};

export const ATTRIBUTE_ICON_OPTIONS = Object.entries(ATTRIBUTE_ICONS).map(([value, { label }]) => ({ value, label }));

/** Sin ícono, o con uno desconocido, no pinta nada. */
export function AttributeIcon({ icon, size = 20 }: { icon: string | null; size?: number }) {
  const Icon = icon ? ATTRIBUTE_ICONS[icon]?.Icon : undefined;
  return Icon ? <Icon size={size} /> : null;
}
