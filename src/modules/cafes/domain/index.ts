// Dominio puro de cafeterías (sin UI ni servidor): seguro para cualquier módulo y para pruebas.
export {
  closingTime,
  formatTime,
  hasScheduleToday,
  isOpenAt,
  isOpenAtMoment,
  nextOpening,
  parseTime,
  rangesOn,
  specialDayOn,
  toLocalMoment,
  type LocalMoment,
  type NextOpening,
  type OpeningShift,
  type SpecialDay,
  type Weekday,
} from "./hours";
export { isOpenDuring } from "./open-during";
export {
  describeSpecialDay,
  holidaySuggestions,
  specialDayLabel,
  upcomingSpecialDays,
  type SpecialDaySuggestion,
} from "./special-days";
export { ATTRIBUTE_GROUP_LABELS, attributeGroupLabel, capitalize, isMarked } from "./attributes";
export { slugify } from "./slug";
export {
  applyPreset,
  closedDays,
  crossesMidnight,
  DAY_NAME,
  DAY_SHORT,
  DEFAULT_RANGE,
  describeDays,
  describeRange,
  describeSchedule,
  scheduleRows,
  toBlocks,
  toggleDay,
  toShifts,
  WEEK_ORDER,
  type ScheduleBlock,
  type ScheduleRow,
  type SchedulePreset,
  type TimeRange,
} from "./schedule";
export {
  describeGaps,
  findLikelyDuplicate,
  findProfileGaps,
  gapsOf,
  partStatus,
  hasRealPin,
  normalizeInstagram,
  profileProgress,
  PROFILE_GAPS,
  PROFILE_PARTS,
  type NearbyCafe,
  type ProfileFacts,
  type ProfileGapKey,
  type ProfilePart,
  type ProfileProgress,
} from "./profile";
export { EDIT_SHEETS, editCafeHref, type EditSheet } from "./edit-links";
export { summarizeCafe } from "./summaries";
