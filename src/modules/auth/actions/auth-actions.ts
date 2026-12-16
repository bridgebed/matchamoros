"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/shared/lib/supabase/server";
import { magicLinkErrorMessage } from "../domain/magic-link-errors";
import { safeNextPath } from "../domain/redirects";

export interface MagicLinkState {
  status: "idle" | "sent" | "error";
  message?: string;
  /** Correo al que se envió el enlace, para poder escribir el código. */
  email?: string;
}

const magicLinkSchema = z.object({
  email: z.email("Escribe un correo válido"),
  next: z.string().optional(),
});

/** Envía el enlace mágico (y código). No crea usuarios: la cuenta se da de alta en Supabase. */
export async function sendMagicLink(_prev: MagicLinkState, formData: FormData): Promise<MagicLinkState> {
  const parsed = magicLinkSchema.safeParse({
    email: formData.get("email"),
    next: formData.get("next") || undefined,
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message };
  }

  const origin = (await headers()).get("origin") ?? "";
  const next = safeNextPath(parsed.data.next);
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    console.error("signInWithOtp", { code: error.code, status: error.status, message: error.message });
    return { status: "error", message: magicLinkErrorMessage(error.code, error.status) };
  }
  return {
    status: "sent",
    email: parsed.data.email,
    message: "Listo. Abre el enlace del correo o escribe aquí el código que viene en él.",
  };
}

export interface OtpCodeState {
  status: "idle" | "error";
  message?: string;
}

const otpCodeSchema = z.object({
  email: z.email(),
  token: z.string().trim().regex(/^\d{6,10}$/, "El código son solo números (6 dígitos o más)"),
  next: z.string().optional(),
});

/**
 * Inicia sesión con el código del correo. Funciona aunque el enlace se abra en
 * otro navegador o la app esté instalada como PWA (no depende de cookies previas).
 */
export async function verifyOtpCode(_prev: OtpCodeState, formData: FormData): Promise<OtpCodeState> {
  const parsed = otpCodeSchema.safeParse({
    email: formData.get("email"),
    token: formData.get("token"),
    next: formData.get("next") || undefined,
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: parsed.data.email,
    token: parsed.data.token,
    type: "email",
  });
  if (error) {
    console.error("verifyOtp", { code: error.code, status: error.status });
    return {
      status: "error",
      message: error.code === "otp_expired" ? "El código expiró o ya se usó. Pide otro." : magicLinkErrorMessage(error.code, error.status),
    };
  }
  redirect(safeNextPath(parsed.data.next));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
