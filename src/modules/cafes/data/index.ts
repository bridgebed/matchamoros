import "server-only";
import { createClient } from "@/shared/lib/supabase/server";
import type { CafeRepository } from "./cafe-repository";
import { SupabaseCafeRepository } from "./supabase-cafe-repository";

/** Único punto donde el módulo se conecta a Supabase (inversión de dependencias). */
export async function getCafeRepository(): Promise<CafeRepository> {
  return new SupabaseCafeRepository(await createClient());
}
