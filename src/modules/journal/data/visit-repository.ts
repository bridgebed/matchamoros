import type { VisitInput } from "../domain/schemas";

export interface RatingDimension {
  key: string;
  label: string;
  sortOrder: number;
}

/** Estado de ánimo. Se edita en Catálogos. */
export interface Mood {
  key: string;
  label: string;
  emoji: string;
}

export interface Tasting {
  id: string;
  menuItemId: string | null;
  /** Nombre a mostrar: el del menú o el que escribiste. */
  name: string;
  freeName: string | null;
  score: number;
  acidity: number | null;
  body: number | null;
  sweetness: number | null;
  flavorNotes: string[];
  wouldOrderAgain: boolean | null;
  notes: string | null;
}

export interface Visit {
  id: string;
  cafeId: string;
  cafeName: string;
  visitedAt: string;
  companions: string | null;
  mood: Mood | null;
  weather: string | null;
  spentMxn: number | null;
  notes: string | null;
  ratings: Record<string, number>;
  tastings: Tasting[];
}

export interface VisitReader {
  listRecent(limit?: number): Promise<Visit[]>;
  listByCafe(cafeId: string): Promise<Visit[]>;
  getById(id: string): Promise<Visit | null>;
  listRatingDimensions(): Promise<RatingDimension[]>;
  listMoods(): Promise<Mood[]>;
}

export interface VisitWriter {
  /** Crea o actualiza (idempotente por id). */
  save(input: VisitInput): Promise<{ id: string }>;
  remove(id: string): Promise<void>;
}

export type VisitRepository = VisitReader & VisitWriter;
