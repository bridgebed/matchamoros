import { describe, expect, it } from "vitest";
import { cafeInputSchema, hoursInputSchema } from "./schemas";
import { slugify } from "./slug";

describe("slugify", () => {
  it("quita acentos y símbolos", () => {
    expect(slugify("Café Ñandú & Co.")).toBe("cafe-nandu-co");
    expect(slugify("  --Hola   Mundo--  ")).toBe("hola-mundo");
  });
});

describe("cafeInputSchema", () => {
  const base = { name: "Café Uno", lat: "25.87", lng: "-97.5" };

  it("genera el slug desde el nombre y normaliza vacíos a null", () => {
    const parsed = cafeInputSchema.parse({ ...base, address: "", website: "" });
    expect(parsed.slug).toBe("cafe-uno");
    expect(parsed.address).toBeNull();
    expect(parsed.website).toBeNull();
    expect(parsed.lat).toBe(25.87);
    expect(parsed.isPublished).toBe(false);
  });

  it("acepta lo que manda el formulario tal cual (campos vacíos)", () => {
    const fromForm = { ...base, priceLevel: "", status: "active", phone: "", instagram: "", website: "", description: "", neighborhood: "", city: "Matamoros", isPublished: false };
    const parsed = cafeInputSchema.parse(fromForm);
    expect(parsed.priceLevel).toBeNull();
    expect(cafeInputSchema.parse({ ...fromForm, priceLevel: "3" }).priceLevel).toBe(3);
  });

  it("rechaza coordenadas fuera de rango y nombres vacíos", () => {
    expect(cafeInputSchema.safeParse({ ...base, lat: "120" }).success).toBe(false);
    expect(cafeInputSchema.safeParse({ ...base, name: " " }).success).toBe(false);
  });

  it("sin pin no se guarda en (0, 0)", () => {
    for (const lat of ["", null, undefined]) {
      const parsed = cafeInputSchema.safeParse({ ...base, lat });
      expect(parsed.error?.issues[0]).toMatchObject({ path: ["lat"], message: "Pon el pin en el mapa" });
    }
  });
});

describe("hoursInputSchema", () => {
  it("acepta turnos que cruzan la medianoche y rechaza horas inválidas", () => {
    expect(hoursInputSchema.safeParse([{ weekday: 6, opensAt: "18:00", closesAt: "01:00" }]).success).toBe(true);
    expect(hoursInputSchema.safeParse([{ weekday: 1, opensAt: "25:00", closesAt: "10:00" }]).success).toBe(false);
    expect(hoursInputSchema.safeParse([{ weekday: 1, opensAt: "10:00", closesAt: "10:00" }]).success).toBe(false);
  });
});

describe("contacto", () => {
  const base = { name: "Café", lat: 25.87, lng: -97.5 };

  it("completa el sitio sin https y limpia el Instagram", () => {
    const parsed = cafeInputSchema.parse({ ...base, website: "cafedelrio.mx", instagram: "@cafedelrio" });
    expect(parsed.website).toBe("https://cafedelrio.mx");
    expect(parsed.instagram).toBe("cafedelrio");
  });

  it("rechaza un sitio que no es dirección", () => {
    expect(cafeInputSchema.safeParse({ ...base, website: "no es url" }).success).toBe(false);
  });
});
