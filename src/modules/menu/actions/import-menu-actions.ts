"use server";

import { z } from "zod";
import { runCafeAction } from "@/shared/lib/actions";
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
  return runCafeAction(cafeId, z.string(), text, async (id, json) => {
    const parsed = parseMenuImportText(json);
    if ("error" in parsed) return { ok: false, error: parsed.error };

    const repo = await getMenuRepository();
    const [categories, items] = await Promise.all([repo.listCategories(), repo.listByCafe(id)]);
    const plan = planMenuImport(parsed.rows, items, categories);

    const changes = plan.filter((p) => p.action !== "skip");
    if (changes.length > 0) await repo.save(id, changes.map((p) => p.input));
    const created = changes.filter((p) => p.action === "create").length;

    return {
      ok: true,
      data: { created, updated: changes.length - created, skipped: plan.length - changes.length },
      message: "Menú importado.",
    };
  });
}
