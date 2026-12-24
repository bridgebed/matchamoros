import "server-only";
import { createClient } from "@/shared/lib/supabase/server";
import type { CatalogRepository } from "./catalog-repository";
import { SupabaseCatalogRepository } from "./supabase-catalog-repository";

export async function getCatalogRepository(): Promise<CatalogRepository> {
  return new SupabaseCatalogRepository(await createClient());
}
