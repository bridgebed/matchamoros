"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { invalidateDirectory } from "@/shared/lib/cache-tags";
import { runAction, validationError } from "@/shared/lib/actions";
import type { ActionResult } from "@/shared/lib/errors";
import { getHappeningRepository } from "../data";
import { happeningInputSchema } from "../domain/schemas";

const idSchema = z.uuid();

export async function saveHappening(cafeId: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsedId = idSchema.safeParse(cafeId);
  if (!parsedId.success) return { ok: false, error: "Cafetería inválida." };
  const parsed = happeningInputSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  return runAction(async () => {
    const saved = await (await getHappeningRepository()).save(parsedId.data, parsed.data);
    refresh();
    invalidateDirectory();
    return { ok: true, data: saved, message: "Guardado." };
  });
}

export async function deleteHappening(id: string): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "Registro inválido." };

  return runAction(async () => {
    await (await getHappeningRepository()).remove(parsedId.data);
    refresh();
    invalidateDirectory();
    return { ok: true, data: undefined, message: "Borrado." };
  });
}
