import { DEFAULT_BRANDING, limitToPlan } from "@/modules/cafe-style/domain";
import { loadBranding } from "@/modules/cafe-style/server";
import { loadSpecialDays } from "@/modules/cafes/server";
import { HAPPENING_COLUMNS, toHappening } from "@/modules/happenings/server";
import { loadCafeRatings } from "@/modules/journal/server";
import { CAFE_PHOTOS_BUCKET } from "@/modules/photos/domain";
import { isFeatured, planOf } from "@/modules/plans/domain";
import { loadPlans } from "@/modules/plans/server";
import { addDays } from "@/shared/lib/datetime";
import { toRepositoryError } from "@/shared/lib/errors";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import type { Weekday } from "@/modules/cafes/domain";
import type { AttributeValue, DirectoryData } from "../domain/types";
import type { DirectoryReader } from "./directory-repository";

const hhmm = (t: string) => t.slice(0, 5);

export class SupabaseDirectoryRepository implements DirectoryReader {
  constructor(private readonly db: AppSupabaseClient) {}

  async load(): Promise<DirectoryData> {
    // Con un día de margen: el caché dura horas y la fecha exacta se evalúa en el navegador.
    const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const [cafes, items, prices, photos, attributes, categories, happenings, specialDays, branding, plans, ratings] = await Promise.all([
      this.db
        .from("cafes")
        .select(
          "id, slug, name, description, address, neighborhood, city, phone, instagram, website, price_level, status, lat, lng, cafe_hours(weekday, opens_at, closes_at), cafe_attributes(attribute_key, value)",
        )
        .eq("is_published", true)
        .neq("status", "closed")
        .order("name"),
      this.db
        .from("menu_items")
        .select("id, cafe_id, name, category_key, tags, is_available, available_from, available_until, sort_order")
        .eq("is_available", true)
        .order("sort_order"),
      this.db.from("menu_item_current_prices").select("menu_item_id, size_label, price_mxn"),
      this.db
        .from("photos")
        .select("owner_type, owner_id, cafe_id, storage_path, caption, sort_order")
        // Las del catálogo y las de visitas que un administrador publicó en la ficha.
        .or("and(owner_type.eq.cafe,is_public.eq.true),and(owner_type.eq.visit,share_status.eq.published)")
        .order("sort_order")
        .order("created_at"),
      this.db.from("attribute_definitions").select("key, label, attribute_group, type, icon, is_filterable").order("sort_order"),
      this.db.from("menu_categories").select("key, label, parent_key").order("sort_order"),
      this.db
        .from("happenings")
        .select(`${HAPPENING_COLUMNS}, cafe_id`)
        .eq("is_published", true)
        .or(`ends_on.is.null,ends_on.gte.${yesterday}`)
        .order("starts_on"),
      // Dos días de margen: en Matamoros puede ser "ayer" en UTC, y el turno de anoche puede seguir abierto.
      loadSpecialDays(this.db, addDays(new Date().toISOString().slice(0, 10), -2)),
      loadBranding(this.db),
      loadPlans(this.db),
      loadCafeRatings(this.db),
    ]);

    for (const r of [cafes, items, prices, photos, attributes, categories, happenings]) {
      if (r.error) throw toRepositoryError(r.error, "No se pudo cargar el directorio");
    }

    const today = new Date().toISOString().slice(0, 10);
    const inSeason = (from: string | null, until: string | null) => (!from || from <= today) && (!until || until >= today);
    const publicUrl = (path: string) => this.db.storage.from(CAFE_PHOTOS_BUCKET).getPublicUrl(path).data.publicUrl;

    return {
      cafes: (cafes.data ?? [])
        .filter((c) => c.lat !== null && c.lng !== null)
        .map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          description: c.description,
          address: c.address,
          neighborhood: c.neighborhood,
          city: c.city,
          phone: c.phone,
          instagram: c.instagram,
          website: c.website,
          priceLevel: c.price_level,
          status: c.status,
          lat: c.lat as number,
          lng: c.lng as number,
          hours: c.cafe_hours.map((h) => ({ weekday: h.weekday as Weekday, opensAt: hhmm(h.opens_at), closesAt: hhmm(h.closes_at) })),
          specialDays: specialDays.get(c.id) ?? [],
          attributes: Object.fromEntries(c.cafe_attributes.map((a) => [a.attribute_key, a.value as AttributeValue])),
          menu: (items.data ?? [])
            .filter((m) => m.cafe_id === c.id && inSeason(m.available_from, m.available_until))
            .map((m) => ({
              name: m.name,
              categoryKey: m.category_key,
              tags: m.tags,
              seasonal: m.available_from !== null || m.available_until !== null,
              prices: (prices.data ?? [])
                .filter((p) => p.menu_item_id === m.id)
                .map((p) => ({ sizeLabel: p.size_label ?? "", priceMxn: Number(p.price_mxn) }))
                .sort((a, b) => a.priceMxn - b.priceMxn),
            })),
          branding: limitToPlan(branding.get(c.id) ?? DEFAULT_BRANDING, planOf(plans, c.id)),
          featured: isFeatured(plans, c.id),
          photos: (photos.data ?? [])
            .filter((p) => (p.owner_type === "cafe" ? p.owner_id : p.cafe_id) === c.id)
            // Primero las del catálogo, para que la portada siga siendo la que eligió el administrador.
            .sort((a, b) => Number(a.owner_type === "visit") - Number(b.owner_type === "visit"))
            .map((p) => ({ url: publicUrl(p.storage_path), caption: p.caption })),
          happenings: (happenings.data ?? []).filter((h) => h.cafe_id === c.id).map(toHappening),
          rating: ratings.get(c.id) ?? null,
        })),
      attributes: (attributes.data ?? [])
        .filter((a) => a.is_filterable)
        .map((a) => ({ key: a.key, label: a.label, group: a.attribute_group, type: a.type, icon: a.icon })),
      categories: (categories.data ?? []).map((c) => ({ key: c.key, label: c.label, parentKey: c.parent_key })),
    };
  }
}
