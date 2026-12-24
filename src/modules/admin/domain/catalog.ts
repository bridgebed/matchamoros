import type { OpeningShift, SpecialDay } from "@/modules/cafes/domain";
import type { Happening } from "@/modules/happenings/domain";
import { normalizeText } from "@/shared/lib/text";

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
  /** De hoy en adelante, en orden. */
  specialDays: SpecialDay[];
  /** Características marcadas, p. ej. "Wifi". */
  highlights: string[];
  /** Lo que hoy se puede pedir, con su precio más bajo. */
  menu: { id: string; name: string; priceMxn: number | null; seasonal: boolean }[];
  hasMenu: boolean;
  hasLocation: boolean;
  photos: { id: string; url: string }[];
  /** Solo los que el público puede ver. */
  happenings: Happening[];
}

export type PendingKey = "ubicacion" | "notas" | "horario" | "foto" | "menu";

interface PendingCheck {
  key: PendingKey;
  title: string;
  /** Etiqueta corta para el filtro y para cada cafetería. */
  short: string;
  hint: string;
  fails: (cafe: AdminCafe) => boolean;
}

/** De lo más urgente a lo menos. */
export const PENDING_CHECKS: readonly PendingCheck[] = [
  { key: "ubicacion", title: "Sin ubicación", short: "Ubicación", hint: "No salen bien en el mapa y «Cómo llegar» falla", fails: (c) => !c.hasLocation },
  {
    key: "notas",
    title: "Descripción con notas de Maps",
    short: "Notas de Maps",
    hint: "El público está leyendo tus apuntes de Google Maps",
    fails: (c) => /\bmaps\b/i.test(c.description ?? ""),
  },
  { key: "horario", title: "Sin horario", short: "Horario", hint: "No se sabe si están abiertas", fails: (c) => c.hours.length === 0 },
  { key: "foto", title: "Sin foto", short: "Foto", hint: "Salen con un dibujo en el directorio y en los posts", fails: (c) => c.photos.length === 0 },
  { key: "menu", title: "Sin menú", short: "Menú", hint: "La gente no las encuentra al buscar una bebida", fails: (c) => !c.hasMenu },
];

export interface PendingCafe {
  id: string;
  name: string;
  place: string;
  photoUrl: string | null;
  missing: PendingKey[];
}

/** Cafeterías públicas a las que les falta algo, primero las que tienen más pendientes. Las que ya cerraron no cuentan. */
export function pendingCafes(cafes: readonly AdminCafe[]): PendingCafe[] {
  return cafes
    .filter((c) => c.isPublished && c.status !== "closed")
    .map((c) => ({
      id: c.id,
      name: c.name,
      place: c.neighborhood ?? c.city,
      photoUrl: c.photos[0]?.url ?? null,
      missing: PENDING_CHECKS.filter((check) => check.fails(c)).map((check) => check.key),
    }))
    .filter((c) => c.missing.length > 0)
    .sort((a, b) => b.missing.length - a.missing.length || a.name.localeCompare(b.name, "es"));
}

/** Las que coinciden con el filtro ("" = todas) y con lo que se escribió, sin importar acentos. */
export function filterPending(cafes: readonly PendingCafe[], key: PendingKey | "", query: string): PendingCafe[] {
  const wanted = normalizeText(query);
  return cafes.filter((c) => (!key || c.missing.includes(key)) && normalizeText(`${c.name} ${c.place}`).includes(wanted));
}
