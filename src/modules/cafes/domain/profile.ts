/**
 * Qué tan completa está la ficha de una cafetería y qué le falta.
 * Dominio puro: la pantalla de edición lo usa para la barra de avance.
 */
import { distanceKm, type LatLng } from "@/shared/lib/geo";
import { slugify } from "./slug";

export type ProfilePart = "datos" | "descripcion" | "contacto" | "horario" | "atributos" | "menu" | "fotos";

export interface ProfileFacts {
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

export const PROFILE_PART_LABELS: Record<ProfilePart, string> = {
  datos: "dirección y precio",
  descripcion: "descripción",
  contacto: "contacto",
  horario: "horario",
  atributos: "cómo es",
  menu: "menú",
  fotos: "fotos",
};

export interface ProfileProgress {
  done: number;
  total: number;
  missing: ProfilePart[];
  title: string;
  hint: string;
}

const has = (v: string | null) => v !== null && v.trim() !== "";

export function profileProgress(f: ProfileFacts): ProfileProgress {
  const checks: Record<ProfilePart, boolean> = {
    datos: has(f.address) && has(f.neighborhood) && f.priceLevel !== null,
    descripcion: has(f.description),
    contacto: has(f.phone) || has(f.instagram) || has(f.website),
    horario: f.hoursCount > 0,
    atributos: f.attributesCount > 0,
    menu: f.menuCount > 0,
    fotos: f.photosCount > 0,
  };
  const parts = Object.keys(checks) as ProfilePart[];
  const missing = parts.filter((p) => !checks[p]);
  const total = parts.length;
  const done = total - missing.length;

  const title =
    done === total ? "Tu ficha está completa" : done >= total - 1 ? "Ya casi" : done >= 3 ? "Tu ficha va a la mitad" : "Tu ficha apenas empieza";

  let hint: string;
  if (missing.length === 0) hint = "Tiene todo lo que la gente busca en el directorio.";
  else if (!checks.horario) {
    const rest = missing.filter((p) => p !== "horario").slice(0, 2).map((p) => PROFILE_PART_LABELS[p]);
    hint = `Lo más importante es el horario: sin él no sabe si está abierta.${rest.length ? ` Después: ${joinEs(rest)}.` : ""}`;
  } else hint = `Le falta: ${joinEs(missing.map((p) => PROFILE_PART_LABELS[p]))}.`;

  return { done, total, missing, title, hint };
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
