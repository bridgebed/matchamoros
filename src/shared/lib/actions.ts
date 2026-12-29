import "server-only";
import { refresh } from "next/cache";
import { cache } from "react";
import { z } from "zod";
import { invalidateDirectory } from "./cache-tags";
import { RepositoryError, toRepositoryError, type ActionResult } from "./errors";
import { createClient } from "./supabase/server";

/** Verifica sesión antes de mutar. La autorización real la hacen las políticas RLS. */
export async function requireSession(): Promise<void> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) throw new RepositoryError("Tu sesión expiró. Vuelve a entrar.");
}

/** ¿Quien tiene la sesión es administrador? Usa la misma función que las políticas de la base; sirve para mostrar u ocultar. */
export async function isAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("is_admin");
  if (error) throw toRepositoryError(error, "No se pudieron revisar tus permisos");
  return data === true;
}

/** Qué puede hacer quien tiene la sesión: solo "admin" y "member" usan el diario. */
export type Access = "admin" | "member" | "pending" | "blocked";

/** Acceso de la sesión actual; `null` si no hay sesión. Se pregunta una sola vez por visita. */
export const getAccess = cache(async (): Promise<Access | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_access");
  if (error) throw toRepositoryError(error, "No se pudo revisar tu acceso");
  return data as Access | null;
});

export function validationError(error: z.ZodError): ActionResult<never> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return { ok: false, error: "Revisa los campos marcados.", fieldErrors };
}

/** Acción que cualquiera puede usar, sin sesión: solo convierte errores conocidos en ActionResult. */
export async function runPublicAction<T>(work: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof RepositoryError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: "Algo salió mal. Intenta de nuevo." };
  }
}

/** Envuelve una acción: revisa la sesión y convierte errores conocidos en ActionResult (DRY). */
export function runAction<T>(work: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  return runPublicAction(async () => {
    await requireSession();
    return work();
  });
}

/**
 * Acción que cambia algo de una cafetería: valida su id y los datos, corre `work`
 * y, si salió bien, actualiza la pantalla y el directorio.
 */
export async function runCafeAction<S extends z.ZodType, T = undefined>(
  cafeId: unknown,
  schema: S,
  input: unknown,
  work: (cafeId: string, data: z.output<S>) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  const id = z.uuid().safeParse(cafeId);
  if (!id.success) return { ok: false, error: "Cafetería inválida." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  return runAction(async () => {
    const result = await work(id.data, parsed.data);
    if (result.ok) {
      refresh();
      invalidateDirectory();
    }
    return result;
  });
}
