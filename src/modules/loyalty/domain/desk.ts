import { z } from "zod";
import { CARD_COLORS, CARD_STAMPS } from "./program";

const movementSchema = z.object({
  id: z.string(),
  kind: z.enum(["stamp", "undone", "reward"]),
  at: z.string(),
  label: z.string().nullable(),
  times: z.number(),
  customer: z.string(),
  staff: z.string(),
});
export type Movement = z.output<typeof movementSchema>;

/** Lo que ve quien administra la tarjeta de una cafetería. */
export const deskSchema = z.object({
  cafe: z.object({ name: z.string(), slug: z.string(), isVisible: z.boolean() }),
  /** ¿Su nivel incluye la tarjeta? ¿Y el segundo premio y el doble sello? */
  allowed: z.boolean(),
  campaigns: z.boolean(),
  program: z
    .object({
      isActive: z.boolean(),
      color: z.enum(CARD_COLORS),
      stamp: z.enum(CARD_STAMPS),
      tagline: z.string().nullable(),
      goal: z.number(),
      reward: z.string(),
      midAt: z.number().nullable(),
      midReward: z.string().nullable(),
      minPurchase: z.number().nullable(),
      dailyMax: z.number(),
      rewardDays: z.number().nullable(),
      doubleWeekday: z.number().nullable(),
    })
    .nullable(),
  customers: z.number(),
  stampsThisWeek: z.number(),
  rewardsGiven: z.number(),
  /** La misma cuenta puso 10 sellos en 10 minutos. */
  alert: z.object({ staff: z.string(), at: z.string() }).nullable(),
  movements: z.array(movementSchema),
});
export type LoyaltyDesk = z.output<typeof deskSchema>;

export function describeMovement(m: Pick<Movement, "kind" | "label" | "times" | "customer">): string {
  if (m.kind === "reward") return `Premio a ${m.customer}: ${m.label}`;
  const what = m.times === 2 ? "Doble sello" : "Sello";
  return m.kind === "undone" ? `${what} deshecho a ${m.customer}` : `${what} a ${m.customer}`;
}
