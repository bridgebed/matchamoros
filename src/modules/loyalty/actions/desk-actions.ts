"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { runAction, validationError } from "@/shared/lib/actions";
import { invalidateDirectory } from "@/shared/lib/cache-tags";
import type { ActionResult } from "@/shared/lib/errors";
import { getLoyaltyRepository } from "../data";
import { parseCode, programInputSchema, type CounterCustomer, type GivenStamp } from "../domain";

const idSchema = z.uuid();
const codeSchema = z.string().transform((v, ctx) => {
  const code = parseCode(v);
  if (code) return code;
  ctx.addIssue({ code: "custom", message: "Ese no es un código de cliente. Son 6 letras y números." });
  return z.NEVER;
});

const firstError = (error: z.ZodError): ActionResult<never> => ({ ok: false, error: error.issues[0]?.message ?? "Datos inválidos." });

export async function saveProgram(cafeId: string, input: unknown): Promise<ActionResult> {
  const id = idSchema.safeParse(cafeId);
  if (!id.success) return { ok: false, error: "Cafetería inválida." };
  const parsed = programInputSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return runAction(async () => {
    await (await getLoyaltyRepository()).saveProgram(id.data, parsed.data);
    refresh();
    invalidateDirectory();
    return { ok: true, data: undefined };
  });
}

export async function findCustomer(cafeId: string, code: string): Promise<ActionResult<CounterCustomer & { code: string }>> {
  const parsed = z.object({ cafeId: idSchema, code: codeSchema }).safeParse({ cafeId, code });
  if (!parsed.success) return firstError(parsed.error);
  return runAction(async () => {
    const customer = await (await getLoyaltyRepository()).findCustomer(parsed.data.cafeId, parsed.data.code);
    return { ok: true, data: { ...customer, code: parsed.data.code } };
  });
}

export async function giveStamp(cafeId: string, code: string): Promise<ActionResult<GivenStamp>> {
  const parsed = z.object({ cafeId: idSchema, code: codeSchema }).safeParse({ cafeId, code });
  if (!parsed.success) return firstError(parsed.error);
  return runAction(async () => ({
    ok: true,
    data: await (await getLoyaltyRepository()).giveStamp(parsed.data.cafeId, parsed.data.code),
  }));
}

export async function undoStamp(visitId: string): Promise<ActionResult> {
  const parsed = idSchema.safeParse(visitId);
  if (!parsed.success) return { ok: false, error: "Sello inválido." };
  return runAction(async () => {
    await (await getLoyaltyRepository()).undoStamp(parsed.data);
    refresh();
    return { ok: true, data: undefined };
  });
}

export async function redeemReward(cafeId: string, code: string, rewardId: string): Promise<ActionResult> {
  const parsed = z.object({ cafeId: idSchema, code: codeSchema, rewardId: idSchema }).safeParse({ cafeId, code, rewardId });
  if (!parsed.success) return firstError(parsed.error);
  return runAction(async () => {
    await (await getLoyaltyRepository()).redeem(parsed.data.cafeId, parsed.data.code, parsed.data.rewardId);
    return { ok: true, data: undefined };
  });
}
