"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { isAdmin, runAction, validationError } from "@/shared/lib/actions";
import { RepositoryError, type ActionResult } from "@/shared/lib/errors";
import { getBadgeRepository } from "../data";
import type { BadgeRepository } from "../data/badge-repository";
import { badgeInputSchema } from "../domain/badges";

/** RLS ya impide escribir a los demás, pero un `update` sin permiso no da error: solo no cambia nada. */
async function change<S extends z.ZodType>(
  schema: S,
  input: unknown,
  work: (repository: BadgeRepository, data: z.output<S>) => Promise<void>,
): Promise<ActionResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return runAction(async () => {
    if (!(await isAdmin())) throw new RepositoryError("Solo un administrador puede cambiar las insignias.");
    await work(await getBadgeRepository(), parsed.data);
    refresh();
    return { ok: true, data: undefined };
  });
}

export const saveBadge = async (input: unknown) => change(badgeInputSchema, input, (r, badge) => r.save(badge));
export const reorderBadges = async (ids: unknown) => change(z.array(z.uuid()).max(500), ids, (r, list) => r.reorder(list));
export const deleteBadge = async (id: unknown) => change(z.uuid(), id, (r, badgeId) => r.remove(badgeId));
