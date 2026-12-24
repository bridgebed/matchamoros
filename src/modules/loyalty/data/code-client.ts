import { toRepositoryError } from "@/shared/lib/errors";
import { createClient } from "@/shared/lib/supabase/client";
import { customerCodeSchema, type CustomerCode } from "../domain";

/** Código vigente del cliente. Va directo del celular a Supabase porque se consulta cada pocos segundos. */
export async function fetchMyCode(): Promise<CustomerCode> {
  const { data, error } = await createClient().rpc("my_loyalty_code");
  if (error) throw toRepositoryError(error, "No se pudo mostrar tu código");
  return customerCodeSchema.parse(data);
}
