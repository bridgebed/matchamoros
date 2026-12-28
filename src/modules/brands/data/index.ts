import "server-only";
import { createClient } from "@/shared/lib/supabase/server";
import { SupabaseBrandRepository, type BrandRepository } from "./brand-repository";

export async function getBrandRepository(): Promise<BrandRepository> {
  return new SupabaseBrandRepository(await createClient());
}
