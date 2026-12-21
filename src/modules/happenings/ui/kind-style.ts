import type { ComponentType } from "react";
import { LeafIcon, MusicIcon, TagIcon } from "@/shared/ui/icons";
import type { HappeningKind } from "../domain/schemas";

/** Ícono y colores de cada tipo: los comparten el boleto y las tarjetas para elegir. */
export const KIND_STYLE: Record<HappeningKind, { Icon: ComponentType<{ size?: number; className?: string }>; fill: string; ink: string; border: string }> = {
  evento: { Icon: MusicIcon, fill: "bg-event", ink: "text-event-ink", border: "border-event-ink" },
  promo: { Icon: TagIcon, fill: "bg-promo", ink: "text-clay-deep", border: "border-clay-deep" },
  temporada: { Icon: LeafIcon, fill: "bg-season", ink: "text-season-ink", border: "border-season-ink" },
};
