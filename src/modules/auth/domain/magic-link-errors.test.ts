import { describe, expect, it } from "vitest";
import { magicLinkErrorMessage } from "./magic-link-errors";

describe("magicLinkErrorMessage", () => {
  it("explica el límite de correos", () => {
    expect(magicLinkErrorMessage("over_email_send_rate_limit")).toMatch(/demasiados correos/);
    expect(magicLinkErrorMessage(undefined, 429)).toMatch(/demasiados correos/);
  });

  it("explica cuando el correo no tiene cuenta", () => {
    expect(magicLinkErrorMessage("otp_disabled")).toMatch(/no tiene cuenta/);
  });

  it("muestra el código cuando no lo conoce", () => {
    expect(magicLinkErrorMessage("algo_nuevo")).toContain("algo_nuevo");
  });
});
