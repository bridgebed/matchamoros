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

/** Muestra u oculta en el directorio sin tocar lo demás. */
export async function setHappeningPublished(id: string, isPublished: boolean): Promise<ActionResult> {
  const parsed = z.object({ id: idSchema, isPublished: z.boolean() }).safeParse({ id, isPublished });
  if (!parsed.success) return { ok: false, error: "Registro inválido." };

  return runAction(async () => {
    await (await getHappeningRepository()).setPublished(parsed.data.id, parsed.data.isPublished);
    refresh();
    invalidateDirectory();
    return { ok: true, data: undefined, message: parsed.data.isPublished ? "Ya se ve en el directorio" : "Oculto del directorio" };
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
