import "server-only";
import { isMissingFunction, toRepositoryError } from "@/shared/lib/errors";
import { createPublicClient } from "@/shared/lib/supabase/public";
import { createClient } from "@/shared/lib/supabase/server";
import type { NewSuggestion, SuggestionReceipt } from "../domain/suggestion";
import { SupabaseSuggestionRepository, type SuggestionRepository } from "./suggestion-repository";

export async function getSuggestionRepository(): Promise<SuggestionRepository> {
  return new SupabaseSuggestionRepository(await createClient());
}

/** Manda una sugerencia sin sesión, para que nunca quede ligada a una cuenta. Si falta la migración, todavía no caben. */
export async function sendSuggestion(cafeId: string, { topic, message }: NewSuggestion): Promise<SuggestionReceipt> {
  const { data, error } = await createPublicClient().rpc("suggest_change", { p_cafe_id: cafeId, p_topic: topic, p_message: message });
  if (error && isMissingFunction(error)) return "full";
  if (error) throw toRepositoryError(error, "No se pudo mandar tu sugerencia");
  return data === "full" ? "full" : "received";
}
