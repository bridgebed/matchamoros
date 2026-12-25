import type { Visit } from "../data/visit-repository";
import { TASTING_SCALES } from "../domain/schemas";
import { parseFlavorNotes } from "../domain/summary";

export interface TastingDraft {
  key: string;
  menuItemId: string;
  freeName: string;
  score: number | null;
  acidity: number | null;
  body: number | null;
  sweetness: number | null;
  flavorNotes: string;
  wouldOrderAgain: boolean | null;
  notes: string;
}

export interface VisitDraft {
  id: string;
  cafeId: string;
  visitedAt: string;
  companions: string;
  mood: string;
  weather: string;
  spentMxn: string;
  notes: string;
  ratings: Record<string, number | null>;
  tastings: TastingDraft[];
}

let tastingSeq = 0;
export const newTasting = (): TastingDraft => ({
  key: `t${++tastingSeq}`,
  menuItemId: "",
  freeName: "",
  score: null,
  acidity: null,
  body: null,
  sweetness: null,
  flavorNotes: "",
  wouldOrderAgain: null,
  notes: "",
});

export const newDraft = (id: string, visitedAt: string, cafeId = ""): VisitDraft => ({
  id,
  cafeId,
  visitedAt,
  companions: "",
  mood: "",
  weather: "",
  spentMxn: "",
  notes: "",
  ratings: {},
  tastings: [newTasting()],
});

/** Renglón que se dejó en blanco: no se guarda ni marca error. */
const isBlank = (t: TastingDraft) =>
  !t.menuItemId && !t.freeName.trim() && t.score === null && t.wouldOrderAgain === null && !t.flavorNotes.trim() && !t.notes.trim() &&
  TASTING_SCALES.every((s) => t[s.key] === null);
export const withoutBlanks = (d: VisitDraft): VisitDraft => ({ ...d, tastings: d.tastings.filter((t) => !isBlank(t)) });

export function toDraft(visit: Visit, visitedAtLocal: string): VisitDraft {
  return {
    id: visit.id,
    cafeId: visit.cafeId,
    visitedAt: visitedAtLocal,
    companions: visit.companions ?? "",
    mood: visit.mood?.key ?? "",
    weather: visit.weather ?? "",
    spentMxn: visit.spentMxn === null ? "" : String(visit.spentMxn),
    notes: visit.notes ?? "",
    ratings: visit.ratings,
    tastings: visit.tastings.map((t) => ({
      key: t.id,
      menuItemId: t.menuItemId ?? "",
      // También el nombre del menú: si ese producto ya no está, se sigue leyendo qué fue.
      freeName: t.freeName ?? t.name,
      score: t.score,
      acidity: t.acidity,
      body: t.body,
      sweetness: t.sweetness,
      flavorNotes: t.flavorNotes.join(", "),
      wouldOrderAgain: t.wouldOrderAgain,
      notes: t.notes ?? "",
    })),
  };
}

/** Payload para la acción: quita lo que el formulario usa solo para pintar. */
export function toPayload(d: VisitDraft) {
  return {
    id: d.id,
    cafeId: d.cafeId,
    visitedAt: d.visitedAt,
    companions: d.companions,
    mood: d.mood,
    weather: d.weather,
    spentMxn: d.spentMxn,
    notes: d.notes,
    ratings: Object.fromEntries(Object.entries(d.ratings).filter(([, v]) => v !== null)),
    tastings: d.tastings.map((t) => ({
      menuItemId: t.menuItemId,
      freeName: t.menuItemId ? "" : t.freeName,
      score: t.score ?? 0,
      acidity: t.acidity,
      body: t.body,
      sweetness: t.sweetness,
      flavorNotes: parseFlavorNotes(t.flavorNotes),
      wouldOrderAgain: t.wouldOrderAgain,
      notes: t.notes,
    })),
  };
}
