import { z } from "zod";
import { formatMxn } from "@/shared/lib/money";
import { CARD_COLORS, CARD_STAMPS } from "./program";

// Las funciones de la base devuelven jsonb: aquí se revisa su forma.

const designSchema = z.object({
  cafeId: z.string(),
  slug: z.string(),
  name: z.string(),
  color: z.enum(CARD_COLORS),
  stamp: z.enum(CARD_STAMPS),
  tagline: z.string().nullable(),
  goal: z.number(),
  reward: z.string(),
  midAt: z.number().nullable(),
  midReward: z.string().nullable(),
  minPurchase: z.number().nullable(),
  doubleWeekday: z.number().nullable(),
});

/** Tarjeta que ofrece una cafetería. */
export const publicProgramSchema = designSchema;
export type PublicProgram = z.output<typeof publicProgramSchema>;

const rewardSchema = z.object({ id: z.string(), label: z.string(), expiresAt: z.string().nullable() });
export type Reward = z.output<typeof rewardSchema>;

/** Tarjeta de un cliente en una cafetería, con los premios que tiene por recoger. */
export const customerCardSchema = designSchema.extend({
  /** Falso si la cafetería la pausó: ya no junta sellos, pero sus premios siguen valiendo. */
  isOpen: z.boolean(),
  stamps: z.number(),
  lastStampAt: z.string().nullable(),
  rewards: z.array(rewardSchema),
});
export type CustomerCard = z.output<typeof customerCardSchema>;

export const myLoyaltySchema = z.object({ name: z.string().nullable(), cards: z.array(customerCardSchema) });
export type MyLoyalty = z.output<typeof myLoyaltySchema>;

export const customerCodeSchema = z.object({ code: z.string(), expiresAt: z.string(), lastActivity: z.string().nullable() });
export type CustomerCode = z.output<typeof customerCodeSchema>;

/** Lo que ve el mostrador al leer un código. */
export const counterCustomerSchema = z.object({
  name: z.string(),
  visitsToday: z.number(),
  dailyMax: z.number(),
  card: customerCardSchema,
});
export type CounterCustomer = z.output<typeof counterCustomerSchema>;

export const givenStampSchema = z.object({ visitId: z.string(), times: z.number(), stamps: z.number(), goal: z.number() });
export type GivenStamp = z.output<typeof givenStampSchema>;

export const customerNameSchema = z.string().trim().min(1, "Escribe tu nombre").max(40, "Máximo 40 letras");

export interface CardSlot {
  number: number;
  filled: boolean;
  /** Aquí se gana un premio. */
  prize: boolean;
}

export function cardSlots({ goal, stamps, midAt }: { goal: number; stamps: number; midAt: number | null }): CardSlot[] {
  return Array.from({ length: goal }, (_, i) => ({ number: i + 1, filled: i < stamps, prize: i + 1 === goal || i + 1 === midAt }));
}

export const visits = (n: number) => `${n} ${n === 1 ? "visita" : "visitas"}`;

/** "Junta 8 visitas: Latte gratis. A la 4.ª: Galleta." */
export function describeProgram({ goal, reward, midAt, midReward }: Pick<PublicProgram, "goal" | "reward" | "midAt" | "midReward">): string {
  const mid = midAt !== null && midReward ? ` A la ${midAt}.ª: ${midReward}.` : "";
  return `Junta ${visits(goal)}: ${reward}.${mid}`;
}

const DAYS = ["domingos", "lunes", "martes", "miércoles", "jueves", "viernes", "sábados"];

/** Condiciones que el cliente debe conocer. */
export function programTerms({ minPurchase, doubleWeekday }: Pick<PublicProgram, "minPurchase" | "doubleWeekday">): string[] {
  return [
    minPurchase !== null ? `Compra mínima de ${formatMxn(minPurchase)}` : null,
    doubleWeekday !== null ? `Doble sello los ${DAYS[doubleWeekday]}` : null,
  ].filter((t) => t !== null);
}

// Código -----------------------------------------------------------------------------

/** Sin 0/O ni 1/I/L, que se confunden al dictarlos. Es el alfabeto de my_loyalty_code(). */
const CODE = /^[A-HJKMNP-Z2-9]{6}$/;

/** Limpia lo escrito o leído por la cámara; `null` si no es un código de cliente. */
export function parseCode(text: string): string | null {
  const code = text.replace(/[\s-]/g, "").toUpperCase();
  return CODE.test(code) ? code : null;
}

/** "K7M4Q2" → "K7M 4Q2" */
export const formatCode = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;

/** Milisegundos → "3:05" */
export function formatCountdown(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
