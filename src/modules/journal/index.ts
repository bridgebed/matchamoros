// API pública del diario (segura para cliente y servidor).
export { TASTING_SCALES, WEATHERS, type TastingInput, type VisitInput } from "./domain/schemas";
export {
  describeVisits,
  favoriteTasting,
  parseFlavorNotes,
  passportStamps,
  recentCompanions,
  summarizeVisits,
  toBadgeVisits,
  visitScore,
  type CafeJournalSummary,
  type CafeRating,
  type PassportStamp,
} from "./domain/summary";
export type { Mood, RatingDimension, Tasting, Visit, VisitReader, VisitWriter } from "./data/visit-repository";
export { VisitForm, type VisitFormProps } from "./ui/visit-form";
export { VisitCard } from "./ui/visit-card";
export { VisitDetail } from "./ui/visit-detail";
export { DeleteVisitButton } from "./ui/delete-visit-button";
export { CafeJournalStrip } from "./ui/cafe-journal-strip";
export { CafeJournal } from "./ui/cafe-journal";
export { JournalBook } from "./ui/journal-book";
export { VisitCelebration } from "./ui/visit-celebration";
export { OutboxAutoSync, PendingVisits } from "./ui/pending-visits";
export type { PendingVisit, VisitOutbox } from "./offline/outbox";
