// API pública del diario (segura para cliente y servidor).
export { TASTING_SCALES, WEATHERS, type TastingInput, type VisitInput } from "./domain/schemas";
export {
  favoriteTasting,
  parseFlavorNotes,
  passportStamps,
  summarizeVisits,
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
export { formatMonthKey } from "./ui/format";
export { Passport } from "./ui/passport";
export { OutboxAutoSync, PendingVisits } from "./ui/pending-visits";
export type { PendingVisit, VisitOutbox } from "./offline/outbox";
