import "server-only";
import { findProfileGaps, hasRealPin, isMarked, toLocalMoment, type Weekday } from "@/modules/cafes/domain";
import { loadSpecialDays } from "@/modules/cafes/server";
import { HAPPENING_COLUMNS, toHappening } from "@/modules/happenings/server";
import { isInSeason, isSeasonal } from "@/modules/menu/domain";
import { CAFE_PHOTOS_BUCKET } from "@/modules/photos/domain";
import { toHHMM } from "@/shared/lib/datetime";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { toRepositoryError } from "@/shared/lib/errors";
import { fetchAll } from "@/shared/lib/supabase/fetch-all";
import { createClient } from "@/shared/lib/supabase/server";
import type { AdminCafe } from "../domain/catalog";


/** Todo el catálogo con la sesión de quien pregunta: RLS decide qué ve, y solo un administrador ve lo oculto. */
export async function loadAdminCatalog(): Promise<AdminCafe[]> {
  const db = await createClient();
  const today = toLocalMoment(new Date(), APP_TIME_ZONE).date;
  const [cafes, definitions, items, photos, happenings, specialDays, prices] = await Promise.all([
    db
      .from("cafes")
      .select(
        "id, slug, name, description, address, neighborhood, city, phone, instagram, website, price_level, status, is_published, lat, lng, cafe_hours(weekday, opens_at, closes_at), cafe_attributes(attribute_key, value)",
      )
      .order("name"),
    db.from("attribute_definitions").select("key, label, type").order("sort_order"),
    fetchAll((from, to) =>
      db
        .from("menu_items")
        .select("id, cafe_id, name, is_available, availableFrom:available_from, availableUntil:available_until", { count: "exact" })
        .order("sort_order")
        .order("id")
        .range(from, to),
    ),
    fetchAll((from, to) =>
      db
        .from("photos")
        .select("id, owner_id, storage_path", { count: "exact" })
        .eq("owner_type", "cafe")
        .order("sort_order")
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    fetchAll((from, to) =>
      db
        .from("happenings")
        .select(`${HAPPENING_COLUMNS}, cafe_id`, { count: "exact" })
        .eq("is_published", true)
        .order("starts_on")
        .order("id")
        .range(from, to),
    ),
    loadSpecialDays(db, today),
    fetchAll((from, to) =>
      db.from("menu_item_current_prices").select("menu_item_id, price_mxn", { count: "exact" }).order("id").range(from, to),
    ),
  ]);
  const error = cafes.error ?? definitions.error ?? items.error ?? photos.error ?? happenings.error ?? prices.error;
  if (error) throw toRepositoryError(error, "No se pudo cargar el panel");

  const count = (ids: string[]) => {
    const totals = new Map<string, number>();
    for (const id of ids) totals.set(id, (totals.get(id) ?? 0) + 1);
    return (id: string) => totals.get(id) ?? 0;
  };
  const menuCount = count((items.data ?? []).map((i) => i.cafe_id));
  const photosCount = count((photos.data ?? []).map((p) => p.owner_id));
  const lowest = new Map<string, number>();
  for (const { menu_item_id: id, price_mxn: price } of prices.data ?? []) {
    if (id !== null && price !== null) lowest.set(id, Math.min(lowest.get(id) ?? Infinity, Number(price)));
  }
  const available = (items.data ?? []).filter((i) => i.is_available && isInSeason(i, today));
  return (cafes.data ?? []).map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    address: c.address,
    neighborhood: c.neighborhood,
    city: c.city,
    instagram: c.instagram,
    priceLevel: c.price_level,
    status: c.status,
    isPublished: c.is_published,
    hours: c.cafe_hours.map((h) => ({ weekday: h.weekday as Weekday, opensAt: toHHMM(h.opens_at), closesAt: toHHMM(h.closes_at) })),
    specialDays: specialDays.get(c.id) ?? [],
    highlights: (definitions.data ?? [])
      .filter((d) => d.type === "boolean" && c.cafe_attributes.some((a) => a.attribute_key === d.key && a.value === true))
      .map((d) => d.label),
    menu: available
      .filter((i) => i.cafe_id === c.id)
      .map((i) => ({ id: i.id, name: i.name, priceMxn: lowest.get(i.id) ?? null, seasonal: isSeasonal(i) })),
    hasMenu: menuCount(c.id) > 0,
    hasLocation: hasRealPin(c.lat, c.lng),
    gaps: findProfileGaps({
      ...c,
      priceLevel: c.price_level,
      hoursCount: c.cafe_hours.length,
      attributesCount: c.cafe_attributes.filter((a) => isMarked(a.value)).length,
      menuCount: menuCount(c.id),
      photosCount: photosCount(c.id),
    }),
    photos: (photos.data ?? [])
      .filter((p) => p.owner_id === c.id)
      .map((p) => ({ id: p.id, url: db.storage.from(CAFE_PHOTOS_BUCKET).getPublicUrl(p.storage_path).data.publicUrl })),
    happenings: (happenings.data ?? []).filter((h) => h.cafe_id === c.id).map(toHappening),
  }));
}
