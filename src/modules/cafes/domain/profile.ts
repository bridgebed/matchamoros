/**
 * Qué tan completa está la ficha de una cafetería y qué le falta.
 * Dominio puro: lo usan la ficha, la lista de cafeterías y el panel.
 */
import { DEFAULT_CENTER } from "@/shared/lib/config";
import { distanceKm, type LatLng } from "@/shared/lib/geo";
import { slugify } from "./slug";

/** Partes de la ficha: cada una es un renglón con su propia hoja, en este orden. */
export const PROFILE_PARTS = ["ubicacion", "horario", "fotos", "menu", "basicos", "contacto", "caracteristicas"] as const;
export type ProfilePart = (typeof PROFILE_PARTS)[number];

export interface ProfileFacts {
  lat: number | null;
  lng: number | null;
  address: string | null;
  neighborhood: string | null;
  priceLevel: number | null;
  description: string | null;
  phone: string | null;
  instagram: string | null;
  website: string | null;
  hoursCount: number;
  attributesCount: number;
  menuCount: number;
  photosCount: number;
}

export type ProfileGapKey =
  | "pin"
  | "notas"
  | "horario"
  | "foto"
  | "menu"
  | "direccion"
  | "colonia"
  | "descripcion"
  | "precio"
  | "contacto"
  | "caracteristicas";

export interface ProfileGap {
  key: ProfileGapKey;
  /** Dónde se llena. */
  part: ProfilePart;
  /** Etiqueta del filtro. */
  label: string;
  /** Cómo se dice en "Falta: horario y precio". */
  short: string;
  /** Nombre del pendiente en el panel. */
  title: string;
  hint: string;
  /** Los que más estorban a quien usa el directorio: salen en el panel. */
  urgent: boolean;
}

const has = (v: string | null) => v !== null && v.trim() !== "";
/** Apuntes de Google Maps y el aviso que deja el importador cuando no viene la ubicación. */
const hasMapsNotes = (f: ProfileFacts) => /\bmaps\b|ubicación pendiente/i.test(f.description ?? "");

/** 0,0 y el centro que pone el importador significan "no se supo", no un lugar. */
export function hasRealPin(lat: number | null, lng: number | null): boolean {
  if (!lat || !lng) return false;
  return Math.abs(lat - DEFAULT_CENTER.lat) > 1e-6 || Math.abs(lng - DEFAULT_CENTER.lng) > 1e-6;
}

const CHECKS: (ProfileGap & { fails: (f: ProfileFacts) => boolean })[] = [
  {
    key: "pin", part: "ubicacion", label: "Pin", short: "pin", title: "Sin ubicación", urgent: true,
    hint: "No salen bien en el mapa y «Cómo llegar» falla",
    fails: (f) => !hasRealPin(f.lat, f.lng),
  },
  {
    key: "notas", part: "basicos", label: "Notas de Maps", short: "quitar las notas de Maps", title: "Descripción con notas de Maps", urgent: true,
    hint: "El público está leyendo tus apuntes de Google Maps",
    fails: hasMapsNotes,
  },
  {
    key: "horario", part: "horario", label: "Horario", short: "horario", title: "Sin horario", urgent: true,
    hint: "No se sabe si están abiertas",
    fails: (f) => f.hoursCount === 0,
  },
  {
    key: "foto", part: "fotos", label: "Fotos", short: "fotos", title: "Sin foto", urgent: true,
    hint: "Salen con un dibujo en el directorio y en los posts",
    fails: (f) => f.photosCount === 0,
  },
  {
    key: "menu", part: "menu", label: "Menú", short: "menú", title: "Sin menú", urgent: true,
    hint: "La gente no las encuentra al buscar una bebida",
    fails: (f) => f.menuCount === 0,
  },
  {
    key: "direccion", part: "ubicacion", label: "Dirección", short: "dirección", title: "Sin dirección", urgent: false,
    hint: "Solo se ubican por el mapa",
    fails: (f) => !has(f.address),
  },
  {
    key: "colonia", part: "ubicacion", label: "Colonia", short: "colonia", title: "Sin colonia", urgent: false,
    hint: "No salen al buscar por colonia",
    fails: (f) => !has(f.neighborhood),
  },
  {
    key: "descripcion", part: "basicos", label: "Descripción", short: "descripción", title: "Sin descripción", urgent: false,
    hint: "No se sabe qué tienen de especial",
    fails: (f) => !has(f.description),
  },
  {
    key: "precio", part: "basicos", label: "Precio", short: "precio", title: "Sin precio", urgent: false,
    hint: "No se sabe qué tan caras son",
    fails: (f) => f.priceLevel === null,
  },
  {
    key: "contacto", part: "contacto", label: "Contacto", short: "contacto", title: "Sin contacto", urgent: false,
    hint: "No hay Instagram, teléfono ni sitio web",
    fails: (f) => !has(f.phone) && !has(f.instagram) && !has(f.website),
  },
  {
    key: "caracteristicas", part: "caracteristicas", label: "Características", short: "características", title: "Sin características", urgent: false,
    hint: "No salen al filtrar por wifi, terraza y demás",
    fails: (f) => f.attributesCount === 0,
  },
];

/** Todo lo que se le puede pedir a una ficha, de lo más urgente a lo menos. */
export const PROFILE_GAPS: readonly ProfileGap[] = CHECKS;

/** Lo que le falta a una cafetería. Es la única definición: la usan la ficha, la lista y el panel. */
export const findProfileGaps = (f: ProfileFacts): ProfileGapKey[] => CHECKS.filter((c) => c.fails(f)).map((c) => c.key);

/** "Falta: horario, menú y precio", o `null` si no falta nada. */
export function describeGaps(keys: readonly ProfileGapKey[]): string | null {
  if (keys.length === 0) return null;
  // "Quitar las notas" va al final para que la lista se lea bien.
  const words = CHECKS.filter((c) => keys.includes(c.key)).sort((a, b) => Number(a.key === "notas") - Number(b.key === "notas"));
  return `Falta: ${joinEs(words.map((c) => c.short))}`;
}

export interface ProfileProgress {
  done: number;
  total: number;
  /** Partes con algo pendiente, en el orden de la ficha. */
  missing: ProfilePart[];
  gaps: ProfileGapKey[];
  title: string;
  hint: string;
}

/** Lo pendiente de una sola parte de la ficha. */
export const gapsOf = (part: ProfilePart, gaps: readonly ProfileGapKey[]): ProfileGapKey[] =>
  CHECKS.filter((c) => c.part === part && gaps.includes(c.key)).map((c) => c.key);

/** Cómo va una parte: qué le falta (`null` si nada) y si ya está lista. Es lo que pinta su renglón. */
export function partStatus(part: ProfilePart, gaps: readonly ProfileGapKey[]) {
  // Una parte de un solo dato no repite su nombre: "Horario", "Sin capturar".
  const single = CHECKS.filter((c) => c.part === part).length === 1;
  const missing = describeGaps(gapsOf(part, gaps));
  const gap = missing && single ? "Sin capturar" : missing;
  return { gap, state: gap ? "neutral" : "done" } as const;
}

export function profileProgress(f: ProfileFacts): ProfileProgress {
  const gaps = findProfileGaps(f);
  const missing = PROFILE_PARTS.filter((part) => gapsOf(part, gaps).length > 0);
  const total = PROFILE_PARTS.length;
  const done = total - missing.length;

  const title =
    done === total ? "Tu ficha está completa" : done >= total - 1 ? "Ya casi" : done >= 3 ? "Tu ficha va a la mitad" : "Tu ficha apenas empieza";
  const pending = describeGaps(gaps);
  return { done, total, missing, gaps, title, hint: pending ? `${pending}.` : "Tiene todo lo que la gente busca en el directorio." };
}

function joinEs(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} y ${items.at(-1)}`;
}

/** "@Cafe.Rio", "instagram.com/cafe.rio/" o "https://www.instagram.com/cafe.rio?igsh=x" → "cafe.rio". */
export function normalizeInstagram(value: string): string {
  return value
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^(www\.)?instagram\.com\//i, "")
    .replace(/[/?#].*$/, "")
    .replace(/^@+/, "");
}

export interface NearbyCafe extends LatLng {
  id: string;
  name: string;
}

/** Radio en el que dos pines se consideran "la misma esquina". */
const SAME_SPOT_KM = 0.04;
/** Radio en el que un nombre parecido ya es sospechoso. */
const SIMILAR_NAME_KM = 0.5;

/**
 * Busca una cafetería ya registrada que pueda ser la misma: con nombre parecido cerca,
 * o cualquiera en el mismo punto. Devuelve la más cercana, con su distancia en km.
 */
export function findLikelyDuplicate(
  name: string,
  point: LatLng | null,
  cafes: readonly NearbyCafe[],
): { cafe: NearbyCafe; km: number } | null {
  if (!point) return null;
  const wanted = slugify(name);
  const candidates = cafes
    .map((cafe) => ({ cafe, km: distanceKm(point, cafe) }))
    .filter(({ cafe, km }) => {
      if (km <= SAME_SPOT_KM) return true;
      if (km > SIMILAR_NAME_KM || wanted.length < 3) return false;
      const other = slugify(cafe.name);
      return other.includes(wanted) || wanted.includes(other);
    })
    .sort((a, b) => a.km - b.km);
  return candidates[0] ?? null;
}
