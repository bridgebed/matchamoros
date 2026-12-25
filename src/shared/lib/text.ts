/** "Café ÑANDÚ" → "cafe nandu": sin acentos ni mayúsculas, para comparar y buscar. */
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/** "1 foto", "3 fotos" */
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Une con " · " lo que sí tiene texto. */
export const joinDots = (parts: readonly (string | null | undefined)[]) => parts.filter(Boolean).join(" · ");
