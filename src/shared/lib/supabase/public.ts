import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/shared/lib/env";
import type { AppSupabaseClient } from "./types";

/**
 * Cliente sin sesión (rol anon) para datos públicos cacheables.
 * No lee cookies, así que se puede usar dentro de "use cache".
 */
export function createPublicClient(): AppSupabaseClient {
  const env = getPublicEnv();
  return createSupabaseClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
