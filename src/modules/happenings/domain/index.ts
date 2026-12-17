// Dominio puro de eventos, promos y temporada.
export {
  addDays,
  appliesOn,
  describeWhen,
  formatShortDate,
  formatTimeRange,
  happeningStatus,
  isHappeningToday,
  nextDate,
  scheduleHappenings,
  type HappeningState,
  type HappeningStatus,
  type ScheduledHappening,
} from "./schedule";
export {
  HAPPENING_KIND_ICONS,
  HAPPENING_KIND_LABELS,
  HAPPENING_KINDS,
  happeningInputSchema,
  type Happening,
  type HappeningInput,
  type HappeningKind,
} from "./schemas";
