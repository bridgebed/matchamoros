"use server";

import { runCafeAction } from "@/shared/lib/actions";
import type { ActionResult } from "@/shared/lib/errors";
import { getStyleRepository } from "../data";
import { cafeStyleSchema, isLogoPathOf } from "../domain/style";

/** Guarda el estilo de la ficha. El logotipo ya subió a Storage desde el navegador; aquí llega su ruta. */
export async function saveCafeStyle(cafeId: string, input: unknown, logoPath: string | null): Promise<ActionResult> {
  return runCafeAction(cafeId, cafeStyleSchema, input, async (id, style) => {
    if (logoPath !== null && (typeof logoPath !== "string" || !isLogoPathOf(id, logoPath))) {
      return { ok: false, error: "Ese logotipo no es de esta cafetería." };
    }
    await (await getStyleRepository()).save(id, style, logoPath);
    return { ok: true, data: undefined, message: "Estilo guardado" };
  });
}
