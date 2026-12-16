import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/shared/lib/cache-tags";
import { createPublicClient } from "@/shared/lib/supabase/public";
import type { DirectoryData } from "../domain/types";
import { SupabaseDirectoryRepository } from "./supabase-directory-repository";

/**
 * Directorio completo, en caché compartida para todos los visitantes.
 * Se invalida al guardar cambios en el catálogo (revalidateTag) y, como
 * respaldo, cada hora (por ejemplo, tras subir fotos).
 */
export async function loadDirectory(): Promise<DirectoryData> {
  "use cache";
  cacheTag(CACHE_TAGS.directory);
  cacheLife("hours");
  return new SupabaseDirectoryRepository(createPublicClient()).load();
}
