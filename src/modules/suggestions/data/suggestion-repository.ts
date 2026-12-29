import { isMissingTable, toRepositoryError } from "@/shared/lib/errors";
import { fetchAll } from "@/shared/lib/supabase/fetch-all";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import type { SuggestedCafe } from "../domain/new-cafe";
import { topicOf, type Suggestion, type SuggestionOutcome } from "../domain/suggestion";

/** Cambios a una ficha o cafeterías que faltan: cada una en su tabla, con las mismas columnas de revisión. */
export type SuggestionKind = "change" | "cafe";
const TABLES = { change: "cafe_suggestions", cafe: "new_cafe_suggestions" } as const;

/** Solo responde a administradores: a los demás, la base no les da ninguna. */
export interface SuggestionRepository {
  /** Las que faltan por revisar, primero las más nuevas. */
  listPending(): Promise<Suggestion[]>;
  /** Las cafeterías nuevas que faltan por revisar. Vacía si falta su migración. */
  listPendingCafes(): Promise<SuggestedCafe[]>;
  /** De los dos tipos. */
  countPending(): Promise<number>;
  review(kind: SuggestionKind, ids: readonly string[], outcome: SuggestionOutcome): Promise<void>;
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

  async listPendingCafes(): Promise<SuggestedCafe[]> {
    // La base no deja juntar más de 40 sin revisar.
    const { data, error } = await this.db
      .from("new_cafe_suggestions")
      .select("id, name, area, instagram, created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: false });
    if (error && isMissingTable(error)) return [];
    if (error) throw toRepositoryError(error, "No se pudieron cargar las cafeterías sugeridas");
    return data.map(({ created_at, ...cafe }) => ({ ...cafe, createdAt: created_at }));
  }

  async countPending(): Promise<number> {
    const counts = await Promise.all(
      Object.values(TABLES).map(async (table) => {
        const { count, error } = await this.db.from(table).select("id", { count: "exact" }).eq("status", "pending").limit(1);
        if (error && isMissingTable(error)) return 0;
        if (error) throw toRepositoryError(error, "No se pudieron contar las sugerencias");
        return count ?? 0;
      }),
    );
    return counts.reduce((sum, n) => sum + n, 0);
  }

  async review(kind: SuggestionKind, ids: readonly string[], outcome: SuggestionOutcome): Promise<void> {
    const { error } = await this.db
      .from(TABLES[kind])
      .update({ status: outcome, reviewed_at: new Date().toISOString() })
      .in("id", ids)
      .eq("status", "pending");
    if (error) throw toRepositoryError(error, "No se pudo guardar la revisión");
  }
}
