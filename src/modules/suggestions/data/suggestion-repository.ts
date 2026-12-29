import { toRepositoryError } from "@/shared/lib/errors";
import { fetchAll } from "@/shared/lib/supabase/fetch-all";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import { topicOf, type Suggestion, type SuggestionOutcome } from "../domain/suggestion";

/** Solo responde a administradores: a los demás, la base no les da ninguna. */
export interface SuggestionRepository {
  /** Las que faltan por revisar, primero las más nuevas. */
  listPending(): Promise<Suggestion[]>;
  countPending(): Promise<number>;
  review(ids: readonly string[], outcome: SuggestionOutcome): Promise<void>;
}

export class SupabaseSuggestionRepository implements SuggestionRepository {
  constructor(private readonly db: AppSupabaseClient) {}

  async listPending(): Promise<Suggestion[]> {
    const { data, error } = await fetchAll((from, to) =>
      this.db
        .from("cafe_suggestions")
        .select("id, cafe_id, topic, message, created_at, cafes!inner(name)", { count: "exact" })
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    );
    if (error) throw toRepositoryError(error, "No se pudieron cargar las sugerencias");
    return data.map((s) => ({
      id: s.id,
      cafeId: s.cafe_id,
      cafeName: s.cafes.name,
      topic: topicOf(s.topic).key,
      message: s.message,
      createdAt: s.created_at,
    }));
  }

  async countPending(): Promise<number> {
    const { count, error } = await this.db.from("cafe_suggestions").select("id", { count: "exact" }).eq("status", "pending").limit(1);
    if (error) throw toRepositoryError(error, "No se pudieron contar las sugerencias");
    return count ?? 0;
  }

  async review(ids: readonly string[], outcome: SuggestionOutcome): Promise<void> {
    const { error } = await this.db
      .from("cafe_suggestions")
      .update({ status: outcome, reviewed_at: new Date().toISOString() })
      .in("id", ids)
      .eq("status", "pending");
    if (error) throw toRepositoryError(error, "No se pudo guardar la revisión");
  }
}
