import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/modules/auth/server";
import { carryLoyaltyCards } from "@/modules/loyalty/server";
import { createClient } from "@/shared/lib/supabase/server";

/** Recibe el enlace mágico del flujo PKCE (plantilla de correo por defecto) o el regreso de Google, y crea la sesión. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const bringCards = await carryLoyaltyCards(supabase);
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await bringCards();
      return NextResponse.redirect(`${origin}${next}`);
    }
    // Lo más común: el enlace se abrió en otro navegador que el que pidió el correo.
    console.error("exchangeCodeForSession", { code: error.code, status: error.status });
  }
  // Google falló o se canceló: la persona conserva su sesión y sus tarjetas.
  if (next.startsWith("/tarjetas")) {
    const taken = searchParams.get("error_code") === "identity_already_exists";
    return NextResponse.redirect(`${origin}/tarjetas?google=${taken ? "existe" : "error"}`);
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
