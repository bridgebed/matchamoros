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

    const changes = plan.filter((p) => p.action !== "skip");
    if (changes.length > 0) await repo.save(parsedId.data, changes.map((p) => p.input));
    const created = changes.filter((p) => p.action === "create").length;

    refresh();
    invalidateDirectory();
    return {
      ok: true as const,
      data: { created, updated: changes.length - created, skipped: plan.length - changes.length },
      message: "Menú importado.",
    };
  });
}
