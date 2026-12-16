// API pública del diario (segura para cliente y servidor).
export { MOODS, TASTING_SCALES, WEATHERS, type TastingInput, type VisitInput } from "./domain/schemas";
export { parseFlavorNotes, summarizeVisits, visitScore, type CafeJournalSummary } from "./domain/summary";
export type { RatingDimension, Tasting, Visit, VisitReader, VisitWriter } from "./data/visit-repository";
export { VisitForm, type VisitFormProps } from "./ui/visit-form";
export { VisitCard } from "./ui/visit-card";
export { VisitDetail } from "./ui/visit-detail";
export { DeleteVisitButton } from "./ui/delete-visit-button";
export { CafeJournal } from "./ui/cafe-journal";
export { formatMonthKey } from "./ui/format";
export { OutboxAutoSync, PendingVisits } from "./ui/pending-visits";
export type { PendingVisit, VisitOutbox } from "./offline/outbox";
