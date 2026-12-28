import "server-only";
import { createClient } from "@/shared/lib/supabase/server";
import { LogoStorage, SupabaseStyleRepository, type StyleRepository } from "./style-repository";

export async function getStyleRepository(): Promise<StyleRepository> {
  return new SupabaseStyleRepository(await createClient());
}

/**
 * Copia a una cafetería el logotipo, el estilo o los dos de otra; lo que no se pide se queda igual.
 * Devuelve qué se copió: sin logotipo en la otra, el de esta no se borra.
 */
export async function copyBranding(from: string, to: string, wanted: { logo: boolean; style: boolean }): Promise<{ logo: boolean; style: boolean }> {
  const db = await createClient();
  const styles = new SupabaseStyleRepository(db);
  const logos = new LogoStorage(db);
  const [source, current] = await Promise.all([styles.getByCafe(from), styles.getByCafe(to)]);
  const copiedLogo = wanted.logo && source.logoPath ? await logos.copy(to, source.logoPath) : null;
  if (!copiedLogo && !wanted.style) return { logo: false, style: false };

  await styles.save(to, wanted.style ? source.style : current.style, copiedLogo ?? current.logoPath);
  if (copiedLogo && current.logoPath) await logos.remove(current.logoPath).catch(() => undefined);
  return { logo: copiedLogo !== null, style: wanted.style };
}
