// API pública del módulo de cafeterías. Otros módulos importan solo desde aquí.
export {
  isOpenAt,
  isOpenAtMoment,
  parseTime,
  toLocalMoment,
  type LocalMoment,
  type OpeningShift,
  type Weekday,
} from "./domain/hours";
