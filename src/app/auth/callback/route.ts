import { NextResponse, type NextRequest } from "next/server";
import { JOURNAL_HOME } from "@/shared/lib/config";
import { createClient } from "@/shared/lib/supabase/server";

/** Recibe el enlace mágico (flujo PKCE) y crea la sesión. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next");
  const next = nextParam?.startsWith("/") && !nextParam.startsWith("//") ? nextParam : JOURNAL_HOME;

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
