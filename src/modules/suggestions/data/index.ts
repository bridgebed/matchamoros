import "server-only";
import { isMissingFunction, toRepositoryError } from "@/shared/lib/errors";
import { createPublicClient } from "@/shared/lib/supabase/public";
import { createClient } from "@/shared/lib/supabase/server";
import type { NewCafe } from "../domain/new-cafe";
import type { NewSuggestion, SuggestionReceipt } from "../domain/suggestion";
import { SupabaseSuggestionRepository, type SuggestionRepository } from "./suggestion-repository";

export async function getSuggestionRepository(): Promise<SuggestionRepository> {
  return new SupabaseSuggestionRepository(await createClient());
}

// Se mandan sin sesión, para que nunca queden ligadas a una cuenta.

export async function sendSuggestion(cafeId: string, { topic, message }: NewSuggestion): Promise<SuggestionReceipt> {
  return toReceipt(await createPublicClient().rpc("suggest_change", { p_cafe_id: cafeId, p_topic: topic, p_message: message }));
}

export async function sendNewCafe({ name, area, instagram }: NewCafe): Promise<SuggestionReceipt> {
  return toReceipt(await createPublicClient().rpc("suggest_cafe", { p_name: name, p_area: area, p_instagram: instagram }));
}

/** Si falta la migración, todavía no caben. */
function toReceipt({ data, error }: { data: string | null; error: { code?: string; message: string } | null }): SuggestionReceipt {
  if (error && isMissingFunction(error)) return "full";
  if (error) throw toRepositoryError(error, "No se pudo mandar tu sugerencia");
  return data === "full" ? "full" : "received";
}
