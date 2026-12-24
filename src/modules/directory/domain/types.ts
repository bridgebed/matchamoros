import type { CafeBranding } from "@/modules/cafe-style/domain";
import type { OpeningShift, SpecialDay } from "@/modules/cafes/domain";
import type { Happening } from "@/modules/happenings/domain";
import type { CafeRating } from "@/modules/journal";

export type AttributeValue = boolean | string | number | null;

export interface DirectoryMenuItem {
  name: string;
  categoryKey: string;
  tags: string[];
  /** Solo está en el menú por un tiempo. */
  seasonal: boolean;
  /** Precio más bajo vigente, para mostrar "desde". */
  prices: { sizeLabel: string; priceMxn: number }[];
}

export interface DirectoryCafe {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  address: string | null;
  neighborhood: string | null;
  city: string;
  phone: string | null;
  instagram: string | null;
  website: string | null;
  priceLevel: number | null;
  status: "active" | "temporarily_closed" | "closed";
  lat: number;
  lng: number;
  hours: OpeningShift[];
  /** Fechas con horario distinto al semanal, en orden (hoy se calcula en el navegador). */
  specialDays: SpecialDay[];
  attributes: Record<string, AttributeValue>;
  menu: DirectoryMenuItem[];
  /** Logotipo, color y lo demás de su estilo (el normal si no ha elegido nada). */
  branding: CafeBranding;
  /** Su nivel le da prioridad en las promociones; se avisa con la etiqueta "Destacado". */
  featured: boolean;
  photos: { url: string; caption: string | null }[];
  /** Eventos, promos y temporada que no han terminado (la vigencia exacta se calcula en el navegador). */
  happenings: Happening[];
  /** Promedio de quienes la calificaron en su diario; null si todavía son muy pocas personas. */
  rating: CafeRating | null;
}

export interface DirectoryAttribute {
  key: string;
  label: string;
  group: string;
  type: "boolean" | "enum" | "number" | "text";
  icon: string | null;
}

export interface DirectoryCategory {
  key: string;
  label: string;
  parentKey: string | null;
}

export interface DirectoryData {
  cafes: DirectoryCafe[];
  attributes: DirectoryAttribute[];
  categories: DirectoryCategory[];
}

export interface LatLng {
  lat: number;
  lng: number;
}
