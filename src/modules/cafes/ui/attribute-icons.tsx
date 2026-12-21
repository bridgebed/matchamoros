import type { ComponentType, SVGProps } from "react";
import {
  BoardGameIcon,
  CardIcon,
  CarIcon,
  LaptopIcon,
  PawIcon,
  PlugIcon,
  SunIcon,
  VolumeIcon,
  WheelchairIcon,
  WifiIcon,
} from "@/shared/ui/icons";

type Icon = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

/** Ícono de cada atributo conocido. Uno nuevo en la base de datos sale sin ícono hasta agregarlo aquí. */
const ATTRIBUTE_ICONS: Record<string, Icon> = {
  wifi: WifiIcon,
  power_outlets: PlugIcon,
  good_for_work: LaptopIcon,
  terrace: SunIcon,
  board_games: BoardGameIcon,
  pet_friendly: PawIcon,
  card_payment: CardIcon,
  parking: CarIcon,
  wheelchair_access: WheelchairIcon,
  noise_level: VolumeIcon,
};

export function AttributeIcon({ attributeKey, size = 20 }: { attributeKey: string; size?: number }) {
  const Icon = ATTRIBUTE_ICONS[attributeKey];
  return Icon ? <Icon size={size} /> : null;
}
