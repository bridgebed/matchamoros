import { APP_TIME_ZONE } from "@/shared/lib/config";
import { toRepositoryError } from "@/shared/lib/errors";
import type { AppSupabaseClient, Json } from "@/shared/lib/supabase/types";
import { toSaveVisitArgs, type VisitInput } from "../domain/schemas";
import type { Mood, RatingDimension, Visit, VisitRepository } from "./visit-repository";

const VISIT_SELECT = `
  id, cafe_id, visited_at, companions, weather, spent_mxn, notes,
  mood:moods(key, label, emoji),
  cafes(name),
  visit_ratings(dimension_key, score),
  tastings(id, menu_item_id, free_name, score, acidity, body, sweetness, flavor_notes, would_order_again, notes, sort_order, menu_items(name))
`;

type VisitRow = {
  id: string;
  cafe_id: string;
  visited_at: string;
  companions: string | null;
  mood: Mood | null;
  weather: string | null;
  spent_mxn: number | null;
  notes: string | null;
  cafes: { name: string } | null;
  visit_ratings: { dimension_key: string; score: number }[];
  tastings: {
    id: string;
    menu_item_id: string | null;
    free_name: string | null;
    score: number;
    acidity: number | null;
    body: number | null;
    sweetness: number | null;
    flavor_notes: string[];
    would_order_again: boolean | null;
    notes: string | null;
    sort_order: number;
    menu_items: { name: string } | null;
  }[];
};

function toVisit(row: VisitRow): Visit {
  return {
    id: row.id,
    cafeId: row.cafe_id,
    cafeName: row.cafes?.name ?? "Cafetería",
    visitedAt: row.visited_at,
    companions: row.companions,
    mood: row.mood,
    weather: row.weather,
    spentMxn: row.spent_mxn === null ? null : Number(row.spent_mxn),
    notes: row.notes,
    ratings: Object.fromEntries(row.visit_ratings.map((r) => [r.dimension_key, r.score])),
    tastings: [...row.tastings]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((t) => ({
        id: t.id,
        menuItemId: t.menu_item_id,
        name: t.menu_items?.name ?? t.free_name ?? "Producto",
        freeName: t.free_name,
        score: t.score,
        acidity: t.acidity,
        body: t.body,
        sweetness: t.sweetness,
        flavorNotes: t.flavor_notes,
        wouldOrderAgain: t.would_order_again,
        notes: t.notes,
      })),
  };
}

export class SupabaseVisitRepository implements VisitRepository {
  constructor(private readonly db: AppSupabaseClient) {}


  async listRecent(limit = 100): Promise<Visit[]> {
    const { data, error } = await this.db
      .from("visits")
      .select(VISIT_SELECT)
      .order("visited_at", { ascending: false })
      .limit(limit)
      .returns<VisitRow[]>();
    if (error) throw toRepositoryError(error, "No se pudo cargar tu diario");
    return data.map(toVisit);
  }

  async listByCafe(cafeId: string): Promise<Visit[]> {
    const { data, error } = await this.db
      .from("visits")
      .select(VISIT_SELECT)
      .eq("cafe_id", cafeId)
      .order("visited_at", { ascending: false })
      .returns<VisitRow[]>();
    if (error) throw toRepositoryError(error, "No se pudieron cargar tus visitas");
    return data.map(toVisit);
  }

  async getById(id: string): Promise<Visit | null> {
    const { data, error } = await this.db
      .from("visits")
      .select(VISIT_SELECT)
      .eq("id", id)
      .returns<VisitRow[]>()
      .maybeSingle();
    if (error) throw toRepositoryError(error, "No se pudo cargar la visita");
    return data ? toVisit(data) : null;
  }

  async listRatingDimensions(): Promise<RatingDimension[]> {
    const { data, error } = await this.db.from("rating_dimensions").select("*").order("sort_order");
    if (error) throw toRepositoryError(error, "No se pudieron cargar las calificaciones");
    return data.map((d) => ({ key: d.key, label: d.label, sortOrder: d.sort_order }));
  }

  async listMoods(): Promise<Mood[]> {
    const { data, error } = await this.db.from("moods").select("key, label, emoji").order("sort_order");
    if (error) throw toRepositoryError(error, "No se pudieron cargar los estados de ánimo");
    return data;
  }

  async save(input: VisitInput): Promise<{ id: string }> {
    const args = toSaveVisitArgs(input, APP_TIME_ZONE);
    const { data, error } = await this.db.rpc("save_visit", {
      p_visit: args.p_visit as Json,
      p_ratings: args.p_ratings as Json,
      p_tastings: args.p_tastings as Json,
    });
    if (error) throw toRepositoryError(error, "No se pudo guardar la visita");
    return { id: data };
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.db.from("visits").delete().eq("id", id);
    if (error) throw toRepositoryError(error, "No se pudo borrar la visita");
  }
}
