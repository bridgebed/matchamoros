"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { JOURNAL_HOME } from "@/shared/lib/config";
import { createClient } from "@/shared/lib/supabase/server";
import { magicLinkErrorMessage } from "../domain/magic-link-errors";

export interface MagicLinkState {
  status: "idle" | "sent" | "error";
  message?: string;
}

const magicLinkSchema = z.object({
  email: z.email("Escribe un correo válido"),
  next: z.string().startsWith("/").default(JOURNAL_HOME),
});

/** Envía el enlace mágico. No crea usuarios: la cuenta se da de alta en Supabase. */
export async function sendMagicLink(
  _prev: MagicLinkState,
  formData: FormData,
): Promise<MagicLinkState> {
  const parsed = magicLinkSchema.safeParse({
    email: formData.get("email"),
    next: formData.get("next") || undefined,
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message };
  }

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(parsed.data.next)}`,
    },
  });

  if (error) {
    console.error("signInWithOtp", { code: error.code, status: error.status, message: error.message });
    return { status: "error", message: magicLinkErrorMessage(error.code, error.status) };
  }
  return { status: "sent", message: "Listo. Revisa tu correo y abre el enlace en este dispositivo." };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
