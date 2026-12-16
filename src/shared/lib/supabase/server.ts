import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { getPublicEnv } from "@/shared/lib/env";

/** Cliente de Supabase para Server Components, Route Handlers y Server Actions. */
export async function createClient() {
  const env = getPublicEnv();
  const cookieStore = await cookies();
  // supabase-js lee la hora (vigencia de la sesión): con Cache Components esto
  // debe ocurrir al atender la petición, no al prerenderizar.
  await io();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Llamado desde un Server Component: el proxy refresca la sesión.
          }
        },
      },
    },
  );
}
