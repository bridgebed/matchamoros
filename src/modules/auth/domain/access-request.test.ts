import { describe, expect, it } from "vitest";
import { accessRequestSchema } from "./access-request";

const valid = { name: " Ana ", email: " ana@correo.com ", password: "cafecito1", instagram: "https://instagram.com/ana.cafe/", note: "" };

describe("accessRequestSchema", () => {
  it("limpia espacios y deja solo el usuario de Instagram", () => {
    expect(accessRequestSchema.parse(valid)).toMatchObject({ name: "Ana", email: "ana@correo.com", instagram: "ana.cafe" });
  });

  it("acepta dejar vacío lo opcional", () => {
    expect(accessRequestSchema.safeParse({ ...valid, instagram: "", note: "" }).success).toBe(true);
  });

  it("pide nombre, correo válido y contraseña de 8 o más", () => {
    const result = accessRequestSchema.safeParse({ ...valid, name: " ", email: "ana", password: "corta" });
    expect(result.error?.issues.map((i) => i.path[0])).toEqual(["name", "email", "password"]);
  });
});
