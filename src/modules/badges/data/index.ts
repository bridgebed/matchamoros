import "server-only";
import { createClient } from "@/shared/lib/supabase/server";
import { SupabaseBadgeRepository, type BadgeRepository } from "./badge-repository";

export async function getBadgeRepository(): Promise<BadgeRepository> {
  return new SupabaseBadgeRepository(await createClient());
}
