import { toRepositoryError } from "@/shared/lib/errors";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import type { MenuItemInput } from "../domain/schemas";
import type { MenuCategory, MenuItem, MenuRepository } from "./menu-repository";

export class SupabaseMenuRepository implements MenuRepository {
  constructor(private readonly db: AppSupabaseClient) {}

  async listCategories(): Promise<MenuCategory[]> {
    const { data, error } = await this.db.from("menu_categories").select("*").order("sort_order");
    if (error) throw toRepositoryError(error, "No se pudieron cargar las categorías");
    return data.map((c) => ({ key: c.key, label: c.label, parentKey: c.parent_key, sortOrder: c.sort_order }));
  }

  async listByCafe(cafeId: string): Promise<MenuItem[]> {
    const { data, error } = await this.db
      .from("menu_items")
      .select("*")
      .eq("cafe_id", cafeId)
      .order("category_key")
      .order("sort_order")
      .order("name");
    if (error) throw toRepositoryError(error, "No se pudo cargar el menú");
    if (data.length === 0) return [];

    const { data: prices, error: pricesError } = await this.db
      .from("menu_item_current_prices")
      .select("menu_item_id, size_label, price_mxn, valid_from")
      .in(
        "menu_item_id",
        data.map((i) => i.id),
      );
    if (pricesError) throw toRepositoryError(pricesError, "No se pudieron cargar los precios");

    return data.map((i) => ({
      id: i.id,
      cafeId: i.cafe_id,
      categoryKey: i.category_key,
      name: i.name,
      description: i.description,
      tags: i.tags,
      isAvailable: i.is_available,
      availableFrom: i.available_from,
      availableUntil: i.available_until,
      prices: (prices ?? [])
        .filter((p) => p.menu_item_id === i.id)
        .map((p) => ({ sizeLabel: p.size_label ?? "", priceMxn: Number(p.price_mxn), validFrom: p.valid_from ?? "" }))
        .sort((a, b) => a.priceMxn - b.priceMxn),
    }));
  }

  async save(cafeId: string, items: MenuItemInput[]): Promise<string[]> {
    const { data, error } = await this.db.rpc("save_menu_items", {
      p_cafe_id: cafeId,
      p_items: items.map((i) => ({
        id: i.id ?? null,
        category_key: i.categoryKey,
        name: i.name,
        description: i.description,
        tags: i.tags,
        is_available: i.isAvailable,
        available_from: i.availableFrom,
        available_until: i.availableUntil,
        prices: i.prices.map((p) => ({ size_label: p.sizeLabel, price_mxn: p.priceMxn })),
      })),
    });
    if (error) throw toRepositoryError(error, "No se pudo guardar el menú");
    return data;
  }

  async remove(itemId: string): Promise<void> {
    const { error } = await this.db.from("menu_items").delete().eq("id", itemId);
    if (error) throw toRepositoryError(error, "No se pudo borrar el producto");
  }
}
