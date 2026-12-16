import "server-only";
import { createClient } from "@/shared/lib/supabase/server";
import { SupabaseVisitRepository } from "./supabase-visit-repository";
import type { VisitRepository } from "./visit-repository";

/** Único punto donde el diario se conecta a Supabase (inversión de dependencias). */
export async function getVisitRepository(): Promise<VisitRepository> {
  return new SupabaseVisitRepository(await createClient());
}
