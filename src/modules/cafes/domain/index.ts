// Dominio puro de cafeterías (sin UI ni servidor): seguro para cualquier módulo y para pruebas.
export {
  formatTime,
  isOpenAt,
  isOpenAtMoment,
  parseTime,
  toLocalMoment,
  type LocalMoment,
  type OpeningShift,
  type Weekday,
} from "./hours";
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
  toBlocks,
  toggleDay,
  toShifts,
  WEEK_ORDER,
  type ScheduleBlock,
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
