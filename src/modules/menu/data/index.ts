import "server-only";
import { createClient } from "@/shared/lib/supabase/server";
import type { MenuRepository } from "./menu-repository";
import { SupabaseMenuRepository } from "./supabase-menu-repository";

export async function getMenuRepository(): Promise<MenuRepository> {
  return new SupabaseMenuRepository(await createClient());
}
