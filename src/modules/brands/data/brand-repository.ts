import { isMissingTable, toRepositoryError } from "@/shared/lib/errors";
import { fetchAll } from "@/shared/lib/supabase/fetch-all";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import type { BrandByCafe } from "../domain/brand";

/** Marca de cada cafetería visible que tiene sucursales. `null` si falta la migración. */
export async function loadBrands(db: AppSupabaseClient): Promise<BrandByCafe | null> {
  const { data, error } = await fetchAll((from, to) =>
    db.from("cafe_brands").select("cafe_id, brands(id, name)", { count: "exact" }).order("cafe_id").range(from, to),
  );
  if (error && isMissingTable(error)) return null;
  if (error) throw toRepositoryError(error, "No se pudieron cargar las sucursales");
  return new Map(data.map((row) => [row.cafe_id, row.brands]));
}

export interface BrandRepository {
  load(): Promise<BrandByCafe | null>;
  /** Liga dos cafeterías; `brandName` se usa solo si ninguna tenía marca. */
  link(cafeId: string, otherId: string, brandName: string): Promise<void>;
  unlink(cafeId: string): Promise<void>;
}

export class SupabaseBrandRepository implements BrandRepository {
  constructor(private readonly db: AppSupabaseClient) {}

  load() {
    return loadBrands(this.db);
  }

  async link(cafeId: string, otherId: string, brandName: string): Promise<void> {
    const { error } = await this.db.rpc("link_cafes", { p_cafe_id: cafeId, p_other_id: otherId, p_brand_name: brandName });
    if (error) throw toRepositoryError(error, "No se pudo ligar la sucursal");
  }

  async unlink(cafeId: string): Promise<void> {
    const { error } = await this.db.rpc("unlink_cafe", { p_cafe_id: cafeId });
    if (error) throw toRepositoryError(error, "No se pudo separar la sucursal");
  }
}
