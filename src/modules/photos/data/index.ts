import "server-only";
import { createClient } from "@/shared/lib/supabase/server";
import { SupabasePhotoRepository, type PhotoRepository } from "./photo-repository";

export async function getPhotoRepository(): Promise<PhotoRepository> {
  return new SupabasePhotoRepository(await createClient());
}
