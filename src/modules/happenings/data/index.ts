import "server-only";
import { createClient } from "@/shared/lib/supabase/server";
import type { HappeningRepository } from "./happening-repository";
import { SupabaseHappeningRepository } from "./supabase-happening-repository";

export async function getHappeningRepository(): Promise<HappeningRepository> {
  return new SupabaseHappeningRepository(await createClient());
}
