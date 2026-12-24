"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { carryLoyaltyCards } from "@/modules/loyalty/server";
import { JOURNAL_HOME } from "@/shared/lib/config";
import { createClient } from "@/shared/lib/supabase/server";
import { accessRequestSchema, type AccessRequestValues } from "../domain/access-request";
import { authErrorMessage, requestErrorMessage, REQUESTS_FULL } from "../domain/auth-errors";
import { emailSchema, passwordSchema } from "../domain/credentials";
import { safeNextPath } from "../domain/redirects";

export interface FormState {
  status: "idle" | "sent" | "ok" | "error";
  message?: string;
  /** Correo usado en el último envío, para no volver a escribirlo. */
  email?: string;
}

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
  const bringCards = await carryLoyaltyCards(supabase);
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    logAuthError("signInWithPassword", error);
    return { status: "error", email: parsed.data.email, message: authErrorMessage(error.code, error.status) };
  }
  await bringCards();
  redirect(safeNextPath(parsed.data.next));
}

export interface RequestState {
  status: "idle" | "sent" | "error";
  message?: string;
  fieldErrors?: Partial<Record<string, string[]>>;
  /** Lo que ya escribió (menos la contraseña), para no perderlo si algo falla. */
  values?: AccessRequestValues;
}

/**
 * Solicita acceso al diario: crea la cuenta, que nace pendiente en la base de datos.
 * Un administrador la aprueba en /diario/admin/usuarios.
 */
export async function requestAccess(_prev: RequestState, formData: FormData): Promise<RequestState> {
  const text = (name: string) => String(formData.get(name) ?? "");
  const values = { name: text("name"), email: text("email"), instagram: text("instagram"), note: text("note") };
  // Campo invisible para personas: si trae algo, lo llenó un robot.
  if (text("website")) return { status: "sent", message: "Listo, recibimos tu solicitud." };

  const parsed = accessRequestSchema.safeParse({ ...values, password: text("password") });
  if (!parsed.success) {
    return { status: "error", message: "Revisa los campos marcados.", fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const { name, email, password, instagram, note } = parsed.data;
  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  // Solo para dar un mensaje claro; el tope lo aplica la base de datos.
  const { data: open } = await supabase.rpc("requests_open");
  if (open === false) return { status: "error", message: REQUESTS_FULL, values };

  const bringCards = await carryLoyaltyCards(supabase);
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: name, instagram, request_note: note },
      emailRedirectTo: `${origin}/auth/callback?next=${JOURNAL_HOME}`,
    },
  });
  if (error) {
    logAuthError("signUp", error);
    return { status: "error", message: requestErrorMessage(error.code, error.status), values };
  }
  // Sin sesión: Supabase pide confirmar el correo antes de entrar.
  if (!data.session) return { status: "sent", message: `Te mandamos un correo a ${email}. Abre su enlace para terminar tu solicitud.` };
  await bringCards();
  redirect(JOURNAL_HOME);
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
  const bringCards = await carryLoyaltyCards(supabase);
  const { error } = await supabase.auth.verifyOtp({ email: parsed.data.email, token: parsed.data.token, type: "email" });
  if (error) {
    logAuthError("verifyOtp", error);
    return {
      status: "error",
      message: error.code === "otp_expired" ? "El código expiró o ya se usó. Pide otro." : authErrorMessage(error.code, error.status),
    };
  }
  await bringCards();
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
