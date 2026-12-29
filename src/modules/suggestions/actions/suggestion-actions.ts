"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { runAction, runPublicAction, validationError } from "@/shared/lib/actions";
import type { ActionResult } from "@/shared/lib/errors";
import { getSuggestionRepository, sendNewCafe, sendSuggestion } from "../data";
import type { SuggestionKind } from "../data/suggestion-repository";
import { newCafeSchema, type NewCafeInput } from "../domain/new-cafe";
import { suggestionSchema, type SuggestionInput, type SuggestionOutcome, type SuggestionReceipt } from "../domain/suggestion";

const reviewSchema = z.object({ kind: z.enum(["change", "cafe"]), ids: z.array(z.uuid()).min(1).max(100), outcome: z.enum(["done", "dismissed"]) });

/** La puede usar cualquiera, sin cuenta. */
export async function suggestChange(cafeId: string, input: SuggestionInput): Promise<ActionResult<SuggestionReceipt>> {
  const id = z.uuid().safeParse(cafeId);
  if (!id.success) return { ok: false, error: "Cafetería inválida." };
  const parsed = suggestionSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return runPublicAction(async () => ({ ok: true as const, data: await sendSuggestion(id.data, parsed.data) }));
}

/** Sugiere una cafetería que falta en el directorio. La puede usar cualquiera, sin cuenta. */
export async function suggestCafe(input: NewCafeInput): Promise<ActionResult<SuggestionReceipt>> {
  const parsed = newCafeSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return runPublicAction(async () => ({ ok: true as const, data: await sendNewCafe(parsed.data) }));
}

/** Marca sugerencias como atendidas o las descarta. La ficha no cambia: eso se hace en sus hojas. */
export async function reviewSuggestions(kind: SuggestionKind, ids: string[], outcome: SuggestionOutcome): Promise<ActionResult> {
  const parsed = reviewSchema.safeParse({ kind, ids, outcome });
  if (!parsed.success) return validationError(parsed.error);
  return runAction(async () => {
    await (await getSuggestionRepository()).review(parsed.data.kind, parsed.data.ids, parsed.data.outcome);
    refresh();
    return { ok: true as const, data: undefined };
  });
}
