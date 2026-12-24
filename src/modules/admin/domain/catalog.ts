import type { OpeningShift } from "@/modules/cafes/domain";
import type { Happening } from "@/modules/happenings/domain";

/** Una cafetería con todo lo que el panel revisa. Incluye las ocultas y las cerradas. */
export interface AdminCafe {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  address: string | null;
  neighborhood: string | null;
  city: string;
  instagram: string | null;
  priceLevel: number | null;
  status: "active" | "temporarily_closed" | "closed";
  isPublished: boolean;
  hours: OpeningShift[];
  /** Características marcadas, p. ej. "Wifi". */
  highlights: string[];
  hasMenu: boolean;
  hasLocation: boolean;
  photos: { id: string; url: string }[];
  /** Solo los que el público puede ver. */
  happenings: Happening[];
}

export interface PendingGroup {
  key: string;
  title: string;
  hint: string;
  cafes: AdminCafe[];
}

const CHECKS: { key: string; title: string; hint: string; fails: (cafe: AdminCafe) => boolean }[] = [
  { key: "ubicacion", title: "Sin ubicación", hint: "No salen bien en el mapa y «Cómo llegar» falla", fails: (c) => !c.hasLocation },
  {
    key: "notas",
    title: "Descripción con notas de Maps",
    hint: "El público está leyendo tus apuntes de Google Maps",
    fails: (c) => /\bmaps\b/i.test(c.description ?? ""),
  },
  { key: "horario", title: "Sin horario", hint: "No se sabe si están abiertas", fails: (c) => c.hours.length === 0 },
  { key: "foto", title: "Sin foto", hint: "Salen con un dibujo en el directorio y en los posts", fails: (c) => c.photos.length === 0 },
  { key: "menu", title: "Sin menú", hint: "La gente no las encuentra al buscar una bebida", fails: (c) => !c.hasMenu },
];

/** Qué falta en las cafeterías públicas, de lo más urgente a lo menos. Las que ya cerraron no cuentan. */
export function pendingWork(cafes: readonly AdminCafe[]): PendingGroup[] {
  const live = cafes.filter((c) => c.isPublished && c.status !== "closed");
  return CHECKS.map(({ fails, ...group }) => ({ ...group, cafes: live.filter(fails) })).filter((g) => g.cafes.length > 0);
}
