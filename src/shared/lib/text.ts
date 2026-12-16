/** "Café ÑANDÚ" → "cafe nandu": sin acentos ni mayúsculas, para comparar y buscar. */
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}
