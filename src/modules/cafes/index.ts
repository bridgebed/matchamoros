// API pública del módulo de cafeterías (segura para cliente y servidor).
export {
  isOpenAt,
  isOpenAtMoment,
  parseTime,
  toLocalMoment,
  type LocalMoment,
  type OpeningShift,
  type Weekday,
} from "./domain/hours";
export { slugify } from "./domain/slug";
export { CAFE_STATUS_LABELS, type CafeInput } from "./domain/schemas";
export type { AttributeDefinition, CafeDetail, CafeReader, CafeSummary, CafeWriter } from "./data/cafe-repository";
export { CafeForm } from "./ui/cafe-form";
export { HoursEditor } from "./ui/hours-editor";
export { AttributePicker } from "./ui/attribute-picker";
export { CafeImporter } from "./ui/cafe-importer";
