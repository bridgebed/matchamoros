import type { OpeningShift, SpecialDay } from "../domain/hours";
import type { AttributesInput, CafeInput, CafePatch, HoursInput, SpecialDaysInput } from "../domain/schemas";

export type CafeStatus = CafeInput["status"];

export interface CafeSummary {
  id: string;
  slug: string;
  name: string;
  neighborhood: string | null;
  instagram: string | null;
  status: CafeStatus;
  isPublished: boolean;
  lat: number | null;
  lng: number | null;
  updatedAt: string;
}

export interface CafeDetail extends Omit<CafeInput, "lat" | "lng"> {
  id: string;
  lat: number | null;
  lng: number | null;
  hours: OpeningShift[];
  /** Desde ayer en adelante (el de ayer puede cruzar la medianoche). */
  specialDays: SpecialDay[];
  attributes: AttributesInput;
}

export interface AttributeDefinition {
  key: string;
  label: string;
  group: string;
  type: "boolean" | "enum" | "number" | "text";
  options: string[] | null;
  icon: string | null;
  isFilterable: boolean;
  sortOrder: number;
}

/** Lectura del catálogo (lo que necesita cualquier pantalla). */
export interface CafeReader {
  listForAdmin(): Promise<CafeSummary[]>;
  getById(id: string): Promise<CafeDetail | null>;
  listAttributeDefinitions(): Promise<AttributeDefinition[]>;
  /** Cafeterías que ya tienen horario, para copiarlo a otra. */
  listSchedules(): Promise<CafeSchedule[]>;
}

export interface CafeSchedule {
  id: string;
  name: string;
  hours: OpeningShift[];
}

/** Escritura del catálogo (solo el diario la usa). */
export interface CafeWriter {
  create(input: CafeInput): Promise<{ id: string }>;
  /** Alta en lote, todo o nada. */
  createMany(inputs: CafeInput[]): Promise<number>;
  /** Cambia solo los datos que llegan; no toca si está publicada (eso es `setPublished`). */
  update(id: string, patch: CafePatch): Promise<void>;
  setPublished(id: string, isPublished: boolean): Promise<void>;
  replaceHours(id: string, hours: HoursInput): Promise<void>;
  /** Reemplaza los días especiales desde `from`; los anteriores no se tocan. */
  replaceSpecialDays(id: string, from: string, days: SpecialDaysInput): Promise<void>;
  replaceAttributes(id: string, attributes: AttributesInput): Promise<void>;
}

export type CafeRepository = CafeReader & CafeWriter;
