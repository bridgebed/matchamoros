import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { isMissingFunction } from "@/shared/lib/errors";
import { CACHE_TAGS } from "@/shared/lib/cache-tags";
import { getPublicEnv } from "@/shared/lib/env";
import { createPublicClient } from "@/shared/lib/supabase/public";
import { createClient } from "@/shared/lib/supabase/server";
import { publicProgramSchema, type PublicProgram } from "../domain";
import type { LoyaltyRepository } from "./loyalty-repository";
import { SupabaseLoyaltyRepository } from "./supabase-loyalty-repository";

export async function getLoyaltyRepository(): Promise<LoyaltyRepository> {
  return new SupabaseLoyaltyRepository(await createClient());
}

/** Cafeterías donde se puede sacar tarjeta. Vacía mientras las tarjetas no abren, para que nada invite a sacar una. */
export async function loadLoyaltyPrograms(): Promise<PublicProgram[]> {
  return (await isLoyaltyOpen()) ? listPrograms() : [];
}

/**
 * Cafeterías con tarjeta activa, en caché con el directorio. Si no se puede leer
 * (p. ej. falta la migración) la lista sale vacía: el directorio no depende de esto.
 */
async function listPrograms(): Promise<PublicProgram[]> {
  "use cache";
  cacheTag(CACHE_TAGS.directory);
  const { data, error } = await createPublicClient().rpc("list_loyalty_programs");
  const programs = z.array(publicProgramSchema).safeParse(data);
  if (error || !programs.success) {
    if (!error || !isMissingFunction(error)) console.error("list_loyalty_programs", error ?? programs.error);
    cacheLife("seconds");
    return [];
  }
  cacheLife("hours");
  return programs.data;
}

const authSettingsSchema = z.object({ external: z.object({ google: z.boolean().optional(), anonymous_users: z.boolean().optional() }) });

/**
 * ¿Ya abrieron las tarjetas? Abren al encender "Allow anonymous sign-ins" en Supabase: sin eso
 * nadie puede sacar la suya. Mientras tanto se muestra el anuncio; lo guardado no se toca.
 */
export async function isLoyaltyOpen(): Promise<boolean> {
  return (await loadAuthSettings()).anonymous_users === true;
}

/** ¿Está encendido "Entrar con Google" en Supabase? Sin eso el botón no se muestra. */
export async function isGoogleEnabled(): Promise<boolean> {
  return (await loadAuthSettings()).google === true;
}

async function loadAuthSettings(): Promise<z.infer<typeof authSettingsSchema>["external"]> {
  "use cache";
  const env = getPublicEnv();
  try {
    const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
    });
    const { external } = authSettingsSchema.parse(await response.json());
    cacheLife("minutes");
    return external;
  } catch {
    cacheLife("seconds"); // que una falla de un momento no deje cerradas las tarjetas
    return {};
  }
}
