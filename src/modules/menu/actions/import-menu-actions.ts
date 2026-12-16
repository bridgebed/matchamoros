"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { invalidateDirectory } from "@/shared/lib/cache-tags";
import { runAction } from "@/shared/lib/actions";
import type { ActionResult } from "@/shared/lib/errors";
import { getMenuRepository } from "../data";
import { parseMenuImportText, planMenuImport } from "../domain/import";

export interface MenuImportResult {
  created: number;
  updated: number;
  skipped: number;
}

/** Importa el menú de una cafetería desde JSON. El plan se recalcula aquí: no se confía en la vista previa. */
export async function importMenu(cafeId: string, text: string): Promise<ActionResult<MenuImportResult>> {
  const parsedId = z.uuid().safeParse(cafeId);
  if (!parsedId.success) return { ok: false, error: "Cafetería inválida." };
  const parsed = parseMenuImportText(typeof text === "string" ? text : "");
  if ("error" in parsed) return { ok: false, error: parsed.error };

  return runAction(async () => {
    const repo = await getMenuRepository();
    const [categories, items] = await Promise.all([repo.listCategories(), repo.listByCafe(parsedId.data)]);
    const plan = planMenuImport(parsed.rows, items, categories);

    let created = 0;
    let updated = 0;
    // En orden: save() ya maneja el historial de precios de cada producto.
    for (const p of plan) {
      if (p.action === "skip") continue;
      await repo.save(parsedId.data, p.input);
      if (p.action === "create") created++;
      else updated++;
    }

    refresh();
    invalidateDirectory();
    return {
      ok: true as const,
      data: { created, updated, skipped: plan.length - created - updated },
      message: "Menú importado.",
    };
  });
}
