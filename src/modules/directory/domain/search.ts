import type { DirectoryCafe } from "./types";

/** "Café Ñandú" → "cafe nandu": sin acentos ni mayúsculas. */
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/** Texto donde se busca: nombre, colonia, descripción y productos del menú. */
export function searchableText(cafe: DirectoryCafe): string {
  return normalizeText(
    [cafe.name, cafe.neighborhood, cafe.description, ...cafe.menu.flatMap((m) => [m.name, ...m.tags])]
      .filter(Boolean)
      .join(" "),
  );
}

/** Todas las palabras de la búsqueda deben aparecer (en cualquier orden). */
export function matchesQuery(cafe: DirectoryCafe, query: string): boolean {
  const words = normalizeText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = searchableText(cafe);
  return words.every((w) => text.includes(w));
}
