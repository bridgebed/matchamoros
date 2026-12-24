import { RepositoryError, toRepositoryError } from "@/shared/lib/errors";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import { withFeature, type PlanCatalog, type PlanFeature } from "../domain/plan";

/** Tabla que aún no existe: el código se publicó antes de aplicar la migración. */
const MISSING_TABLE = ["42P01", "PGRST205"];

/** Niveles y a quién se asignaron (de todas las cafeterías visibles o de una). `null` si falta la migración. */
export async function loadPlans(db: AppSupabaseClient, cafeId?: string): Promise<PlanCatalog | null> {
  let assignments = db.from("cafe_plans").select("cafe_id, plan_key");
  if (cafeId) assignments = assignments.eq("cafe_id", cafeId);
  const [plans, assigned] = await Promise.all([db.from("plans").select("key, label, features").order("sort_order"), assignments]);
  const error = plans.error ?? assigned.error;
  if (error && MISSING_TABLE.includes(error.code)) return null;
  if (plans.error) throw toRepositoryError(plans.error, "No se pudieron cargar los niveles");
  if (assigned.error) throw toRepositoryError(assigned.error, "No se pudieron cargar los niveles");
  return { plans: plans.data, assigned: new Map(assigned.data.map((a) => [a.cafe_id, a.plan_key])) };
}

export interface PlanRepository {
  load(cafeId?: string): Promise<PlanCatalog | null>;
  assign(cafeId: string, planKey: string): Promise<void>;
  setFeature(planKey: string, feature: PlanFeature, on: boolean): Promise<void>;
}

export class SupabasePlanRepository implements PlanRepository {
  constructor(private readonly db: AppSupabaseClient) {}

  load(cafeId?: string) {
    return loadPlans(this.db, cafeId);
  }

  async assign(cafeId: string, planKey: string): Promise<void> {
    const { error } = await this.db.from("cafe_plans").upsert({ cafe_id: cafeId, plan_key: planKey });
    if (error) throw toRepositoryError(error, "No se pudo cambiar el nivel");
  }

  async setFeature(planKey: string, feature: PlanFeature, on: boolean): Promise<void> {
    const { data, error } = await this.db.from("plans").select("features").eq("key", planKey).maybeSingle();
    if (error) throw toRepositoryError(error, "No se pudo cambiar el nivel");
    if (!data) throw new RepositoryError("Ese nivel ya no existe.");
    // Con select: si RLS no deja escribir, no hay renglón y se avisa en vez de fingir que se guardó.
    const saved = await this.db.from("plans").update({ features: withFeature(data.features, feature, on) }).eq("key", planKey).select("key").single();
    if (saved.error) throw toRepositoryError(saved.error, "No se pudo cambiar el nivel");
  }
}
