import { describe, expect, it } from "vitest";
import { authRedirectFor, safeNextPath } from "./redirects";

describe("safeNextPath", () => {
  it("solo acepta rutas internas", () => {
    expect(safeNextPath("/diario/cafeterias")).toBe("/diario/cafeterias");
    expect(safeNextPath("//evil.com")).toBe("/diario");
    expect(safeNextPath("https://evil.com")).toBe("/diario");
    expect(safeNextPath(undefined)).toBe("/diario");
  });
});

describe("authRedirectFor", () => {
  it("manda ?code= de la página de inicio al callback", () => {
    const r = authRedirectFor(new URL("https://app.test/?code=abc"));
    expect(r?.pathname).toBe("/auth/callback");
    expect(r?.searchParams.get("code")).toBe("abc");
    expect(r?.searchParams.get("next")).toBe("/diario");
  });

  it("manda ?token_hash= a confirm y conserva la ruta", () => {
    const r = authRedirectFor(new URL("https://app.test/diario/cafeterias?token_hash=t1&type=magiclink"));
    expect(r?.pathname).toBe("/auth/confirm");
    expect(r?.searchParams.get("type")).toBe("magiclink");
    expect(r?.searchParams.get("next")).toBe("/diario/cafeterias");
  });

  it("no toca rutas de auth ni páginas normales", () => {
    expect(authRedirectFor(new URL("https://app.test/auth/callback?code=abc"))).toBeNull();
    expect(authRedirectFor(new URL("https://app.test/directorio"))).toBeNull();
  });
});
