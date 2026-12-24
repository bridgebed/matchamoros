import { NextResponse, type NextRequest } from "next/server";
import { authRedirectFor } from "@/modules/auth/server";
import { updateSession } from "@/shared/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  // Un enlace de inicio de sesión que cayó en otra ruta se reenvía a /auth/*.
  const authRedirect = authRedirectFor(request.nextUrl);
  if (authRedirect) return NextResponse.redirect(authRedirect);
  return updateSession(request);
}

export const config = {
  matcher: [
    // Todo excepto archivos estáticos, imágenes, manifest e íconos.
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icons/|vendor/|fonts/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
