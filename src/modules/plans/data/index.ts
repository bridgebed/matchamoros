import "server-only";
import { createClient } from "@/shared/lib/supabase/server";
import { SupabasePlanRepository, type PlanRepository } from "./plan-repository";

export async function getPlanRepository(): Promise<PlanRepository> {
  return new SupabasePlanRepository(await createClient());
}
