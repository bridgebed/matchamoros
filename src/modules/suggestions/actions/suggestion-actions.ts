"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { runAction, validationError } from "@/shared/lib/actions";
import type { ActionResult } from "@/shared/lib/errors";
import { getSuggestionRepository } from "../data";
import type { SuggestionOutcome } from "../domain/suggestion";

const reviewSchema = z.object({ ids: z.array(z.uuid()).min(1).max(100), outcome: z.enum(["done", "dismissed"]) });

/** Marca sugerencias como atendidas o las descarta. La ficha no cambia: eso se hace en sus hojas. */
export async function reviewSuggestions(ids: string[], outcome: SuggestionOutcome): Promise<ActionResult> {
  const parsed = reviewSchema.safeParse({ ids, outcome });
  if (!parsed.success) return validationError(parsed.error);
  return runAction(async () => {
    await (await getSuggestionRepository()).review(parsed.data.ids, parsed.data.outcome);
    refresh();
    return { ok: true as const, data: undefined };
  });
}
