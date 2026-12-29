import { PROFILE_PARTS, type ProfilePart } from "./profile";

/** Hojas de la ficha para editar que se pueden abrir desde un enlace: `/diario/cafeterias/[id]?abre=...`. */
export const EDIT_SHEETS = [...PROFILE_PARTS, "dias-especiales", "eventos"] as const;
export type EditSheet = ProfilePart | "dias-especiales" | "eventos";

/** Lo que más cambia, en el orden del menú de la ficha pública. */
export const QUICK_EDITS: readonly { sheet: EditSheet; label: string; summary: string }[] = [
  { sheet: "horario", label: "Horario", summary: "Los días y horas que abre" },
  { sheet: "dias-especiales", label: "Días especiales", summary: "Festivos y días que cierra" },
  { sheet: "menu", label: "Menú", summary: "Productos y precios" },
  { sheet: "eventos", label: "Eventos y promos", summary: "Lo que quieras anunciar" },
  { sheet: "fotos", label: "Fotos", summary: "Agregar, ordenar o quitar" },
];

/** Enlace a la ficha para editar. `from` dice a dónde regresa y `sheet`, qué hoja abre al llegar. */
export function editCafeHref(cafeId: string, from: "ficha" | "sugerencias", sheet?: EditSheet | null): string {
  return `/diario/cafeterias/${cafeId}?desde=${from}${sheet ? `&abre=${sheet}` : ""}`;
}
