import { normalizeText } from "@/shared/lib/text";
import type { ExistingMenuItem } from "./import";
import type { MenuItemInput } from "./schemas";

/**
 * Qué guardar para que un menú tenga los productos de otro. El que ya existe con el mismo nombre
 * se actualiza (conserva su historial de precios), los demás se crean y ninguno se borra.
 */
export function planMenuCopy(source: readonly ExistingMenuItem[], target: readonly ExistingMenuItem[]): MenuItemInput[] {
  const pending = [...target];
  return source.map((item) => {
    const index = pending.findIndex((t) => normalizeText(t.name) === normalizeText(item.name));
    // Se saca de la lista: si el menú repite un nombre, cada uno va con el suyo.
    const current = index === -1 ? undefined : pending.splice(index, 1)[0];
    return {
      id: current?.id,
      categoryKey: item.categoryKey,
      name: item.name,
      description: item.description,
      tags: item.tags,
      isAvailable: item.isAvailable,
      availableFrom: item.availableFrom,
      availableUntil: item.availableUntil,
      // Sin precio en la otra, se queda el que ya tenía.
      prices: (item.prices.length > 0 ? item.prices : (current?.prices ?? [])).map(({ sizeLabel, priceMxn }) => ({ sizeLabel, priceMxn })),
    };
  });
}
