import "server-only";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";

/**
 * Quien juntó sellos solo con su nombre no los pierde al entrar a una cuenta.
 * Llámalo antes de iniciar sesión y ejecuta lo que devuelve después, con el mismo cliente.
 * Nunca impide entrar: si algo falla, solo queda en el registro.
 */
export async function carryLoyaltyCards(db: AppSupabaseClient): Promise<() => Promise<void>> {
  const nothing = async () => undefined;
  const { data: auth } = await db.auth.getClaims();
  if (auth?.claims.is_anonymous !== true) return nothing;

  const { data: token, error } = await db.rpc("start_loyalty_transfer");
  if (error) console.error("start_loyalty_transfer", error);
  if (!token) return nothing;
  return async () => {
    const { error } = await db.rpc("claim_loyalty_transfer", { p_token: token });
    if (error) console.error("claim_loyalty_transfer", error);
  };
}
