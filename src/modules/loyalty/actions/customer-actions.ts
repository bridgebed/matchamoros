"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { RepositoryError, type ActionResult } from "@/shared/lib/errors";
import { createClient } from "@/shared/lib/supabase/server";
import { isLoyaltyOpen } from "../data";
import { SupabaseLoyaltyRepository } from "../data/supabase-loyalty-repository";
import { customerNameSchema } from "../domain";

const NOT_OPEN = "Las tarjetas abren muy pronto. Todavía no se puede sacar una.";

/**
 * Crea la tarjeta. A quien no tiene sesión le abre una sin correo ni contraseña, y solo
 * en este momento: Supabase limita cuántas se abren por hora desde la misma red.
 */
export async function joinProgram(cafeId: string, slug: string, name: string): Promise<ActionResult> {
  const parsed = z.object({ cafeId: z.uuid(), slug: z.string().min(1), name: customerNameSchema }).safeParse({ cafeId, slug, name });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisa tu nombre." };

  if (!(await isLoyaltyOpen())) return { ok: false, error: NOT_OPEN };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) {
      console.error("signInAnonymously", { code: error.code, status: error.status });
      return { ok: false, error: signInMessage(error) };
    }
  }
  try {
    await new SupabaseLoyaltyRepository(supabase).join(parsed.data.cafeId, parsed.data.name);
  } catch (error) {
    if (error instanceof RepositoryError) return { ok: false, error: error.message };
    throw error;
  }
  redirect(`/tarjetas/${encodeURIComponent(parsed.data.slug)}?nueva=1`);
}

function signInMessage({ code, status }: { code?: string; status?: number }): string {
  if (code === "anonymous_provider_disabled") return NOT_OPEN;
  if (status === 429) return "Mucha gente está sacando su tarjeta en esta red. Intenta con tus datos móviles o en unos minutos.";
  return "No se pudo crear tu tarjeta. Intenta de nuevo.";
}

/** Guarda en Google las tarjetas de esta sesión, para recuperarlas en otro celular. */
export async function saveWithGoogle(): Promise<ActionResult> {
  return goToGoogle(async (supabase, options) => supabase.auth.linkIdentity({ provider: "google", options }));
}

/** Entra con Google. Si esta sesión ya tenía tarjetas, /auth/callback las junta con las de la cuenta. */
export async function enterWithGoogle(): Promise<ActionResult> {
  return goToGoogle(async (supabase, options) => supabase.auth.signInWithOAuth({ provider: "google", options }));
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function goToGoogle(
  start: (supabase: Supabase, options: { redirectTo: string }) => Promise<{ data: { url: string | null }; error: { code?: string; status?: number } | null }>,
): Promise<ActionResult> {
  const origin = (await headers()).get("origin") ?? "";
  const { data, error } = await start(await createClient(), { redirectTo: `${origin}/auth/callback?next=/tarjetas` });
  if (error || !data.url) {
    console.error("google", { code: error?.code, status: error?.status });
    return { ok: false, error: "No se pudo abrir Google. Intenta más tarde; tus sellos siguen aquí." };
  }
  redirect(data.url);
}
