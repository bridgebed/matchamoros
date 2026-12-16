import { toRepositoryError } from "@/shared/lib/errors";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import { diffPrices, type MenuItemInput } from "../domain/schemas";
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

  async save(cafeId: string, input: MenuItemInput): Promise<{ id: string }> {
    const row = {
      cafe_id: cafeId,
      category_key: input.categoryKey,
      name: input.name,
      description: input.description,
      tags: input.tags,
      is_available: input.isAvailable,
      available_from: input.availableFrom,
      available_until: input.availableUntil,
    };

    const { data, error } = input.id
      ? await this.db.from("menu_items").update(row).eq("id", input.id).eq("cafe_id", cafeId).select("id").single()
      : await this.db.from("menu_items").insert(row).select("id").single();
    if (error) throw toRepositoryError(error, "No se pudo guardar el producto");

    const { data: current, error: currentError } = await this.db
      .from("menu_item_current_prices")
      .select("size_label, price_mxn")
      .eq("menu_item_id", data.id);
    if (currentError) throw toRepositoryError(currentError, "No se pudieron leer los precios");

    const { toInsert, toRemove } = diffPrices(
      current.map((p) => ({ sizeLabel: p.size_label ?? "", priceMxn: Number(p.price_mxn) })),
      input.prices,
    );

    if (toRemove.length > 0) {
      const { error: removeError } = await this.db
        .from("menu_item_prices")
        .delete()
        .eq("menu_item_id", data.id)
        .in("size_label", toRemove);
      if (removeError) throw toRepositoryError(removeError, "No se pudieron quitar presentaciones");
    }

    if (toInsert.length > 0) {
      const { error: insertError } = await this.db.from("menu_item_prices").insert(
        toInsert.map((p) => ({ menu_item_id: data.id, size_label: p.sizeLabel, price_mxn: p.priceMxn })),
      );
      if (insertError) throw toRepositoryError(insertError, "No se pudieron guardar los precios");
    }

    return { id: data.id };
  }

  async remove(itemId: string): Promise<void> {
    const { error } = await this.db.from("menu_items").delete().eq("id", itemId);
    if (error) throw toRepositoryError(error, "No se pudo borrar el producto");
  }
}
