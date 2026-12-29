import { describe, expect, it } from "vitest";
import { createHref, newCafeSchema } from "./new-cafe";

const valid = { name: "Café Nube", area: "Centro", instagram: "" };
const errors = (input: unknown) => newCafeSchema.safeParse(input).error?.issues.map((i) => i.path.join("."));

describe("newCafeSchema", () => {
  it("limpia espacios y deja solo el usuario de Instagram", () => {
    expect(newCafeSchema.parse({ name: "  Café   Nube ", area: " Centro", instagram: "https://www.instagram.com/cafe.nube?igsh=x" })).toEqual({
      name: "Café Nube",
      area: "Centro",
      instagram: "cafe.nube",
    });
    expect(newCafeSchema.parse(valid).instagram).toBeNull();
  });

  it("pide nombre y zona, sin enlaces", () => {
    expect(errors({ ...valid, name: " ", area: "" })).toEqual(["name", "area"]);
    expect(errors({ ...valid, name: "www.anuncio.mx" })).toEqual(["name"]);
    expect(errors({ ...valid, instagram: "café nube" })).toEqual(["instagram"]);
  });
});

describe("createHref", () => {
  it("lleva los datos al alta", () => {
    expect(createHref({ name: "Té & Café", area: "Centro", instagram: null })).toBe("/diario/cafeterias/nueva?nombre=T%C3%A9+%26+Caf%C3%A9&zona=Centro");
  });
});
