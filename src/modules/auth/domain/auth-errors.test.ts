import { describe, expect, it } from "vitest";
import { authErrorMessage } from "./auth-errors";

describe("authErrorMessage", () => {
  it("explica el límite de correos", () => {
    expect(authErrorMessage("over_email_send_rate_limit")).toMatch(/demasiados correos/);
    expect(authErrorMessage(undefined, 429)).toMatch(/demasiados correos/);
  });

  it("explica cuando el correo no tiene cuenta", () => {
    expect(authErrorMessage("otp_disabled")).toMatch(/no tiene cuenta/);
  });

  it("explica credenciales incorrectas", () => {
    expect(authErrorMessage("invalid_credentials")).toBe("Correo o contraseña incorrectos.");
  });

  it("muestra el código cuando no lo conoce", () => {
    expect(authErrorMessage("algo_nuevo")).toContain("algo_nuevo");
  });
});
