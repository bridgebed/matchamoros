"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/shared/lib/supabase/server";
import { authErrorMessage } from "../domain/auth-errors";
import { safeNextPath } from "../domain/redirects";

export interface FormState {
  status: "idle" | "sent" | "ok" | "error";
  message?: string;
  /** Correo usado en el último envío, para no volver a escribirlo. */
  email?: string;
}

const emailSchema = z.email("Escribe un correo válido");
const passwordSchema = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(72, "La contraseña es demasiado larga");

function logAuthError(where: string, error: { code?: string; status?: number }) {
  console.error(where, { code: error.code, status: error.status });
}

/** Inicio de sesión principal: correo y contraseña. */
export async function signInWithPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = z
    .object({ email: emailSchema, password: z.string().min(1, "Escribe tu contraseña"), next: z.string().optional() })
    .safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
      next: formData.get("next") || undefined,
    });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    logAuthError("signInWithPassword", error);
    return { status: "error", email: parsed.data.email, message: authErrorMessage(error.code, error.status) };
  }
  redirect(safeNextPath(parsed.data.next));
}

/** Respaldo si olvidas la contraseña: envía un correo con enlace y código. No crea usuarios. */
export async function sendMagicLink(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = z
    .object({ email: emailSchema, next: z.string().optional() })
    .safeParse({ email: formData.get("email"), next: formData.get("next") || undefined });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message };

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
    logAuthError("signInWithOtp", error);
    return { status: "error", message: authErrorMessage(error.code, error.status) };
  }
  return {
    status: "sent",
    email: parsed.data.email,
    message: "Listo. Escribe aquí el código del correo (o abre su enlace).",
  };
}

/**
 * Inicia sesión con el código del correo. Funciona aunque el enlace se abra en
 * otro navegador o la app esté instalada como PWA (no depende de cookies previas).
 */
export async function verifyOtpCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = z
    .object({
      email: emailSchema,
      token: z.string().trim().regex(/^\d{6,10}$/, "El código son solo números (6 dígitos o más)"),
      next: z.string().optional(),
    })
    .safeParse({ email: formData.get("email"), token: formData.get("token"), next: formData.get("next") || undefined });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email: parsed.data.email, token: parsed.data.token, type: "email" });
  if (error) {
    logAuthError("verifyOtp", error);
    return {
      status: "error",
      message: error.code === "otp_expired" ? "El código expiró o ya se usó. Pide otro." : authErrorMessage(error.code, error.status),
    };
  }
  // Si entró con código porque olvidó la contraseña, lo llevamos a cambiarla.
  redirect(parsed.data.next ? safeNextPath(parsed.data.next) : "/diario/cuenta");
}

/** Cambia la contraseña del usuario con sesión iniciada. */
export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = z
    .object({ password: passwordSchema, confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: "Las contraseñas no coinciden" })
    .safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    logAuthError("updateUser", error);
    return { status: "error", message: authErrorMessage(error.code, error.status) };
  }
  return { status: "ok", message: "Contraseña guardada. La próxima vez entra con ella." };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
