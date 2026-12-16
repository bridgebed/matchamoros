// Dominio puro de cafeterías (sin UI ni servidor): seguro para cualquier módulo y para pruebas.
export {
  isOpenAt,
  isOpenAtMoment,
  parseTime,
  toLocalMoment,
  type LocalMoment,
  type OpeningShift,
  type Weekday,
} from "./hours";
export { slugify } from "./slug";
