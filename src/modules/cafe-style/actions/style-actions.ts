"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { runAction, validationError } from "@/shared/lib/actions";
import { invalidateDirectory } from "@/shared/lib/cache-tags";
import type { ActionResult } from "@/shared/lib/errors";
import { getStyleRepository } from "../data";
import { cafeStyleSchema, isLogoPathOf } from "../domain/style";

/** Guarda el estilo de la ficha. El logotipo ya subió a Storage desde el navegador; aquí llega su ruta. */
export async function saveCafeStyle(cafeId: string, input: unknown, logoPath: string | null): Promise<ActionResult> {
  const parsedId = z.uuid().safeParse(cafeId);
  if (!parsedId.success) return { ok: false, error: "Cafetería inválida." };
  const parsed = cafeStyleSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  if (logoPath !== null && (typeof logoPath !== "string" || !isLogoPathOf(parsedId.data, logoPath))) {
    return { ok: false, error: "Ese logotipo no es de esta cafetería." };
  }

  return runAction(async () => {
    await (await getStyleRepository()).save(parsedId.data, parsed.data, logoPath);
    refresh();
    invalidateDirectory();
    return { ok: true, data: undefined, message: "Estilo guardado" };
  });
}
