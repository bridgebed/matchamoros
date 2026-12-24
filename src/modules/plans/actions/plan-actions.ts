"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { runAction, validationError } from "@/shared/lib/actions";
import { invalidateDirectory } from "@/shared/lib/cache-tags";
import type { ActionResult } from "@/shared/lib/errors";
import { getPlanRepository } from "../data";
import { PLAN_FEATURES, type PlanFeature } from "../domain/plan";

const planKey = z.string().regex(/^[a-z][a-z0-9_]*$/);
const featureKey = z.enum(PLAN_FEATURES.map((f) => f.key) as [PlanFeature, ...PlanFeature[]]);

/** Asigna el nivel de una cafetería. La base solo se lo permite al administrador. */
export async function assignPlan(cafeId: string, plan: string): Promise<ActionResult> {
  const parsed = z.object({ cafeId: z.uuid(), plan: planKey }).safeParse({ cafeId, plan });
  if (!parsed.success) return validationError(parsed.error);
  return runAction(async () => {
    await (await getPlanRepository()).assign(parsed.data.cafeId, parsed.data.plan);
    refresh();
    invalidateDirectory();
    return { ok: true, data: undefined, message: "Nivel cambiado" };
  });
}

/** Agrega o quita algo de un nivel, para todas las cafeterías que lo tienen. */
export async function setPlanFeature(plan: string, feature: string, on: boolean): Promise<ActionResult> {
  const parsed = z.object({ plan: planKey, feature: featureKey, on: z.boolean() }).safeParse({ plan, feature, on });
  if (!parsed.success) return validationError(parsed.error);
  return runAction(async () => {
    await (await getPlanRepository()).setFeature(parsed.data.plan, parsed.data.feature, parsed.data.on);
    refresh();
    invalidateDirectory();
    return { ok: true, data: undefined, message: "Nivel actualizado" };
  });
}
