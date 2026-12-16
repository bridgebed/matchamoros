"use server";

import { refresh } from "next/cache";
import { invalidateDirectory } from "@/shared/lib/cache-tags";
import { runAction } from "@/shared/lib/actions";
import type { ActionResult } from "@/shared/lib/errors";
import { getCafeRepository } from "../data";
import { parseImportText, planImport, type ImportOptions } from "../domain/import";

/** Importa cafeterías desde JSON. El plan se recalcula aquí: no se confía en la vista previa del cliente. */
export async function importCafes(
  text: string,
  options: ImportOptions,
): Promise<ActionResult<{ created: number; skipped: number }>> {
  const parsed = parseImportText(typeof text === "string" ? text : "");
  if ("error" in parsed) return { ok: false, error: parsed.error };

  return runAction(async () => {
    const repo = await getCafeRepository();
    const existing = await repo.listForAdmin();
    const plan = planImport(parsed.rows, existing.map((c) => c.slug), { publishReady: Boolean(options?.publishReady) });
    const toCreate = plan.flatMap((p) => (p.action === "create" ? [p.input] : []));
    const created = await repo.createMany(toCreate);
    refresh();
    invalidateDirectory();
    return {
      ok: true as const,
      data: { created, skipped: plan.length - toCreate.length },
      message: `Listo: ${created} importadas.`,
    };
  });
}
