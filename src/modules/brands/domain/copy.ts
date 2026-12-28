/** Lo que se puede copiar de una sucursal a otra, en el orden en que se ofrece. */
export const COPY_PARTS = [
  { key: "menu", label: "Menú" },
  { key: "logo", label: "Logotipo" },
  { key: "style", label: "Estilo y página" },
  { key: "description", label: "Descripción" },
  { key: "instagram", label: "Instagram" },
] as const;
export type CopyPart = (typeof COPY_PARTS)[number]["key"];

/** "Se copió: Menú y Logotipo. Sin capturar en la otra: Instagram." `null` si no había nada que copiar. */
export function describeCopy(wanted: readonly CopyPart[], copied: readonly CopyPart[]): string | null {
  if (copied.length === 0) return null;
  const names = (keep: (key: CopyPart) => boolean) =>
    new Intl.ListFormat("es-MX").format(COPY_PARTS.filter((p) => keep(p.key)).map((p) => p.label));
  const missing = names((key) => wanted.includes(key) && !copied.includes(key));
  return `Se copió: ${names((key) => copied.includes(key))}.${missing ? ` Sin capturar en la otra: ${missing}.` : ""}`;
}
