import "server-only";
import { getAccess } from "@/shared/lib/actions";
import { createClient } from "@/shared/lib/supabase/server";
import { SupabaseUserRepository } from "./supabase-user-repository";
import type { UserRepository } from "./user-repository";

export async function getUserRepository(): Promise<UserRepository> {
  return new SupabaseUserRepository(await createClient());
}

/** Con qué permiso abre quien tiene la sesión la ficha de una cafetería; `null` si no puede editarla. */
export async function getCafeRole(cafeId: string): Promise<"admin" | "manager" | null> {
  const access = await getAccess();
  if (access === "admin") return access;
  if (access !== "member") return null;
  return (await (await getUserRepository()).listAssignments(cafeId)).length > 0 ? "manager" : null;
}
