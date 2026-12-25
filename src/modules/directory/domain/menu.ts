import { isInSeason } from "@/modules/menu/domain";
import type { DirectoryCafe } from "./types";

/** La cafetería con lo que se puede pedir en esa fecha: el directorio en caché trae también lo que está por empezar. */
export function withMenuOn(cafe: DirectoryCafe, date: string): DirectoryCafe {
  const menu = cafe.menu.filter((m) => isInSeason(m, date));
  return menu.length === cafe.menu.length ? cafe : { ...cafe, menu };
}
