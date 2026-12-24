import { describe, expect, it } from "vitest";
import { authErrorMessage, requestErrorMessage } from "./auth-errors";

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

describe("requestErrorMessage", () => {
  it("manda a Instagram si no se reciben solicitudes, en vez de decir que no hay cuenta", () => {
    expect(requestErrorMessage("signup_disabled")).toContain("@matchamoros");
  });

  it("avisa si el correo ya tiene cuenta", () => {
    expect(requestErrorMessage("user_already_exists")).toMatch(/ya tiene cuenta/);
  });

  it("usa los mensajes de siempre para lo demás", () => {
    expect(requestErrorMessage("weak_password")).toBe(authErrorMessage("weak_password"));
  });
});
