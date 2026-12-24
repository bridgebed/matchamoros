import { redirect } from "next/navigation";
import { getAccess, type Access } from "@/shared/lib/actions";
import { JOURNAL_HOME } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";

/**
 * Regresa al inicio del diario a quien no puede usar una sección. Va en un layout,
 * dentro de su propio <Suspense>, para no frenar la pantalla. Los datos los cuida RLS.
 */
export async function AccessGuard({ allow }: { allow: Access[] }) {
  const { data: access, error } = await loadOrError(getAccess);
  // Sin acceso (`null`) también regresa: un cliente con tarjeta tiene sesión, pero no diario.
  if (error === null && (!access || !allow.includes(access))) redirect(JOURNAL_HOME);
  return null;
}
