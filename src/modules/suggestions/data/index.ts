import "server-only";
import { createClient } from "@/shared/lib/supabase/server";
import { SupabaseSuggestionRepository, type SuggestionRepository } from "./suggestion-repository";

export async function getSuggestionRepository(): Promise<SuggestionRepository> {
  return new SupabaseSuggestionRepository(await createClient());
}
