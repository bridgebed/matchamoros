"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { invalidateDirectory } from "@/shared/lib/cache-tags";
import { runAction, validationError } from "@/shared/lib/actions";
import type { ActionResult } from "@/shared/lib/errors";
import { getMenuRepository } from "../data";
import { menuItemInputSchema } from "../domain/schemas";

const idSchema = z.uuid();

export async function saveMenuItem(cafeId: string, input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsedId = idSchema.safeParse(cafeId);
  const parsed = menuItemInputSchema.safeParse(input);
  if (!parsedId.success) return { ok: false, error: "Cafetería inválida." };
  if (!parsed.success) return validationError(parsed.error);

  return runAction(async () => {
    const [id] = await (await getMenuRepository()).save(parsedId.data, [parsed.data]);
    refresh();
    invalidateDirectory();
    return { ok: true, data: { id }, message: "Producto guardado." };
  });
}

export async function deleteMenuItem(itemId: string): Promise<ActionResult> {
  const parsedId = idSchema.safeParse(itemId);
  if (!parsedId.success) return { ok: false, error: "Producto inválido." };

  return runAction(async () => {
    await (await getMenuRepository()).remove(parsedId.data);
    refresh();
    invalidateDirectory();
    return { ok: true, data: undefined, message: "Producto borrado." };
  });
}
