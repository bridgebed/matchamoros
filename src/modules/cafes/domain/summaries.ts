/** Una línea por cada parte de la ficha, con lo que ya se capturó. Vacía si no hay nada. */
import { priceLevelLabel } from "@/shared/lib/money";
import { joinDots } from "@/shared/lib/text";
import type { OpeningShift, SpecialDay } from "./hours";
import { describeSchedule } from "./schedule";
import { CAFE_STATUS_LABELS, type CafeInput } from "./schemas";
import { describeSpecialDay, specialDayLabel, upcomingSpecialDays } from "./special-days";

type SummarizedCafe = Pick<
  CafeInput,
  "address" | "neighborhood" | "priceLevel" | "status" | "description" | "instagram" | "phone" | "website"
> & { hours: OpeningShift[]; specialDays: SpecialDay[] };

const MAX_EXCERPT = 80;
const excerpt = (text: string | null) => (text && text.length > MAX_EXCERPT ? `${text.slice(0, MAX_EXCERPT).trimEnd()}...` : text);

/** `today` es la fecha local: los días especiales que ya pasaron no cuentan. */
export function summarizeCafe(cafe: SummarizedCafe, today: string) {
  return {
    location: [cafe.address, cafe.neighborhood].filter(Boolean).join(", "),
    schedule: joinDots(describeSchedule(cafe.hours)),
    specialDays: joinDots(upcomingSpecialDays(cafe.specialDays, today).map((d) => `${specialDayLabel(d.date, today)}: ${describeSpecialDay(d)}`)),
    basics: joinDots([
      priceLevelLabel(cafe.priceLevel),
      cafe.status === "active" ? null : CAFE_STATUS_LABELS[cafe.status],
      excerpt(cafe.description),
    ]),
    contact: joinDots([cafe.instagram ? `@${cafe.instagram}` : null, cafe.phone, cafe.website?.replace(/^https?:\/\/(www\.)?/, "")]),
  };
}
