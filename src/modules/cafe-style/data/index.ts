import "server-only";
import { createClient } from "@/shared/lib/supabase/server";
import { SupabaseStyleRepository, type StyleRepository } from "./style-repository";

export async function getStyleRepository(): Promise<StyleRepository> {
  return new SupabaseStyleRepository(await createClient());
}
