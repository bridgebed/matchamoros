import { JOURNAL_HOME } from "@/shared/lib/config";

/** Solo rutas internas ("/algo"), nunca "//otro-sitio" ni URLs absolutas. */
export function safeNextPath(value: unknown, fallback = JOURNAL_HOME): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")
    ? value
    : fallback;
}

/**
 * Si Supabase manda al usuario a una ruta cualquiera con ?code= o ?token_hash=
 * (por ejemplo cuando la Redirect URL no está en la lista permitida y cae en la
 * Site URL), devuelve la ruta de auth que debe procesarlo.
 */
export function authRedirectFor(url: URL): URL | null {
  const { pathname, searchParams } = url;
  if (pathname.startsWith("/auth/")) return null;

  const target = new URL(url.toString());
  target.search = "";
  if (searchParams.has("code")) {
    target.pathname = "/auth/callback";
    target.searchParams.set("code", searchParams.get("code")!);
  } else if (searchParams.has("token_hash")) {
    target.pathname = "/auth/confirm";
    target.searchParams.set("token_hash", searchParams.get("token_hash")!);
    target.searchParams.set("type", searchParams.get("type") ?? "email");
  } else {
    return null;
  }
  target.searchParams.set("next", safeNextPath(searchParams.get("next") ?? (pathname === "/" ? undefined : pathname)));
  return target;
}
