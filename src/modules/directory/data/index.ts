import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/shared/lib/cache-tags";
import { RepositoryError } from "@/shared/lib/errors";
import { createPublicClient } from "@/shared/lib/supabase/public";
import type { DirectoryData } from "../domain/types";
import { SupabaseDirectoryRepository } from "./supabase-directory-repository";

type CachedDirectory = { ok: true; data: DirectoryData } | { ok: false; message: string; code?: string };

/**
 * Directorio completo, en caché compartida para todos los visitantes.
 * Se invalida al guardar cambios en el catálogo (revalidateTag) y, como
 * respaldo, cada hora (por ejemplo, tras subir fotos).
 *
 * Los errores no se lanzan dentro de "use cache": al cruzar ese límite pierden
 * su clase (RepositoryError) y en producción la página entera se cae con
 * "This page couldn't load". Se devuelven como dato y se relanzan afuera.
 */
async function loadDirectoryCached(): Promise<CachedDirectory> {
  "use cache";
  cacheTag(CACHE_TAGS.directory);
  try {
    const data = await new SupabaseDirectoryRepository(createPublicClient()).load();
    cacheLife("hours");
    return { ok: true, data };
  } catch (error) {
    if (!(error instanceof RepositoryError)) throw error;
    // No guardar el error por horas: que el siguiente intento vuelva a consultar.
    cacheLife("seconds");
    return { ok: false, message: error.message, code: error.code };
  }
}

export async function loadDirectory(): Promise<DirectoryData> {
  const result = await loadDirectoryCached();
  if (!result.ok) throw new RepositoryError(result.message, result.code);
  return result.data;
}
