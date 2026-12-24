// API pública del módulo de cafeterías (segura para cliente y servidor).
export {
  isOpenAt,
  isOpenAtMoment,
  parseTime,
  toLocalMoment,
  type LocalMoment,
  type OpeningShift,
  type SpecialDay,
  type Weekday,
} from "./domain/hours";
export { slugify } from "./domain/slug";
export { CAFE_STATUS_LABELS, type CafeInput } from "./domain/schemas";
export type { AttributeDefinition, CafeDetail, CafeReader, CafeSchedule, CafeSummary, CafeWriter } from "./data/cafe-repository";
export { CafeForm } from "./ui/cafe-form";
export { QuickCafeForm } from "./ui/quick-cafe-form";
export { ATTRIBUTE_ICON_OPTIONS, AttributeIcon } from "./ui/attribute-icons";
export { PublishSwitch } from "./ui/publish-switch";
export { CafePreviewCard, ProfileProgressCard } from "./ui/cafe-overview";
export { HoursEditor } from "./ui/hours-editor";
export { SpecialDaysEditor } from "./ui/special-days-editor";
export { AttributePicker } from "./ui/attribute-picker";
export { CafeImporter } from "./ui/cafe-importer";
