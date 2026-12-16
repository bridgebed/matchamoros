import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/modules/auth/server";
import { createClient } from "@/shared/lib/supabase/server";

/** Recibe el enlace mágico del flujo PKCE (plantilla de correo por defecto) y crea la sesión. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    // Lo más común: el enlace se abrió en otro navegador que el que pidió el correo.
    console.error("exchangeCodeForSession", { code: error.code, status: error.status });
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
