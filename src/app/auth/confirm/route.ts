import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/modules/auth/server";
import { carryLoyaltyCards } from "@/modules/loyalty/server";
import { createClient } from "@/shared/lib/supabase/server";

/**
 * Enlace con token_hash (plantilla de correo personalizada). A diferencia del
 * flujo PKCE de /auth/callback, funciona aunque el correo se abra en otro
 * navegador o dispositivo.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = (searchParams.get("type") ?? "email") as EmailOtpType;
  const next = safeNextPath(searchParams.get("next"));

  if (tokenHash) {
    const supabase = await createClient();
    const bringCards = await carryLoyaltyCards(supabase);
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) {
      await bringCards();
      return NextResponse.redirect(`${origin}${next}`);
    }
    console.error("verifyOtp token_hash", { code: error.code, status: error.status });
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
