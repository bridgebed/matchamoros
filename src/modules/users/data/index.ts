import "server-only";
import { createClient } from "@/shared/lib/supabase/server";
import { SupabaseUserRepository } from "./supabase-user-repository";
import type { UserRepository } from "./user-repository";

export async function getUserRepository(): Promise<UserRepository> {
  return new SupabaseUserRepository(await createClient());
}
