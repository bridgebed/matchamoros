import type { HappeningColor } from "../domain/schemas";

/** Colores que puede llevar un tipo: los comparten el boleto, las tarjetas para elegir y Catálogos. */
export const KIND_COLORS: Record<HappeningColor, { label: string; fill: string; ink: string; border: string }> = {
  event: { label: "Azul", fill: "bg-event", ink: "text-event-ink", border: "border-event-ink" },
  promo: { label: "Terracota", fill: "bg-promo", ink: "text-clay-deep", border: "border-clay-deep" },
  season: { label: "Olivo", fill: "bg-season", ink: "text-season-ink", border: "border-season-ink" },
  forest: { label: "Verde", fill: "bg-leaf", ink: "text-forest", border: "border-forest" },
};
