// Dominio puro de cafeterías (sin UI ni servidor): seguro para cualquier módulo y para pruebas.
export {
  closingTime,
  formatTime,
  hasScheduleToday,
  isOpenAt,
  isOpenAtMoment,
  nextOpening,
  parseTime,
  specialDayOn,
  toLocalMoment,
  type LocalMoment,
  type NextOpening,
  type OpeningShift,
  type SpecialDay,
  type Weekday,
} from "./hours";
export {
  describeSpecialDay,
  holidaySuggestions,
  specialDayLabel,
  upcomingSpecialDays,
  type SpecialDaySuggestion,
} from "./special-days";
export { ATTRIBUTE_GROUP_LABELS, attributeGroupLabel, capitalize } from "./attributes";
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
  findLikelyDuplicate,
  normalizeInstagram,
  profileProgress,
  PROFILE_PART_LABELS,
  type NearbyCafe,
  type ProfileFacts,
  type ProfilePart,
  type ProfileProgress,
} from "./profile";
