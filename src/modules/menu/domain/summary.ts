import { plural } from "@/shared/lib/text";
import { isSeasonal, type Season } from "./season";

/** "12 productos · 2 de temporada", o `null` si no hay menú. */
export function describeMenu(items: readonly Season[]): string | null {
  if (items.length === 0) return null;
  const seasonal = items.filter(isSeasonal).length;
  return `${plural(items.length, "producto", "productos")}${seasonal ? ` · ${seasonal} de temporada` : ""}`;
}
