import { z } from "zod";

export const CARD_COLORS = ["forest", "clay", "sky", "bean", "cream"] as const;
export type CardColor = (typeof CARD_COLORS)[number];
export const CARD_STAMPS = ["bean", "heart", "leaf", "cup"] as const;
export type CardStamp = (typeof CARD_STAMPS)[number];

/** Los mismos límites están en la migración de loyalty_programs. */
export const GOAL_MIN = 4;
export const GOAL_MAX = 12;
export const REWARD_DAYS = [30, 60, 90] as const;

const emptyToNull = (v: string | null | undefined) => (v ? v : null);

/** Lo que define la cafetería. Los campos de campañas (segundo premio y doble sello) son del nivel Pro. */
export const programInputSchema = z
  .object({
    isActive: z.boolean(),
    color: z.enum(CARD_COLORS),
    stamp: z.enum(CARD_STAMPS),
    tagline: z.string().trim().max(60, "Máximo 60 letras").nullish().transform(emptyToNull),
    goal: z.number().int().min(GOAL_MIN).max(GOAL_MAX),
    reward: z.string().trim().min(1, "Escribe el premio").max(60, "Máximo 60 letras"),
    midAt: z.number().int().min(1).nullable(),
    midReward: z.string().trim().max(60, "Máximo 60 letras").nullish().transform(emptyToNull),
    minPurchase: z
      .union([z.number(), z.string()])
      .nullish()
      .transform((v) => (v === "" || v == null ? null : Number(v)))
      .refine((v) => v === null || (Number.isFinite(v) && v > 0 && v <= 10000), "Monto inválido"),
    dailyMax: z.number().int().min(1).max(5),
    rewardDays: z.number().int().min(7).max(365).nullable(),
    doubleWeekday: z.number().int().min(0).max(6).nullable(),
  })
  .refine((v) => v.midAt === null || v.midReward !== null, { message: "Escribe el segundo premio", path: ["midReward"] })
  .refine((v) => v.midAt === null || v.midAt < v.goal, { message: "Va antes del premio final", path: ["midAt"] })
  .transform((v) => (v.midAt === null ? { ...v, midReward: null } : v));

export type ProgramInput = z.output<typeof programInputSchema>;

export const DEFAULT_PROGRAM: ProgramInput = {
  isActive: true,
  color: "forest",
  stamp: "bean",
  tagline: null,
  goal: 8,
  reward: "",
  midAt: null,
  midReward: null,
  minPurchase: null,
  dailyMax: 1,
  rewardDays: 60,
  doubleWeekday: null,
};

/** Visita del segundo premio al cambiar la meta: se queda donde estaba si todavía cabe. */
export const clampMidAt = (midAt: number, goal: number) => Math.min(Math.max(midAt, 1), goal - 1);
