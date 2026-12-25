import { describe, expect, it } from "vitest";
import { placeLogo, suggestLogoFit } from "./logo";
import { DEFAULT_PAGE } from "./page";
import { cafeStyleSchema, DEFAULT_STYLE, describeStyle, isLogoPathOf, limitToPlan, parseStyle, splitHighlights, toggleHighlight } from "./style";

describe("parseStyle", () => {
  it("conserva lo válido y usa lo normal en lo demás", () => {
    expect(parseStyle({ color: "cielo", seal: "dragon", tagline: " Tostamos aquí ", futuro: 1 })).toEqual({
      color: "cielo",
      seal: "bean",
      tagline: "Tostamos aquí",
      highlights: [],
      page: DEFAULT_PAGE,
    });
  });

  it("aguanta cualquier cosa guardada", () => {
    for (const bad of [null, undefined, "x", [], {}, { highlights: "wifi" }]) expect(parseStyle(bad)).toEqual(DEFAULT_STYLE);
  });
});

describe("cafeStyleSchema", () => {
  it("al guardar sí rechaza lo inválido", () => {
    expect(cafeStyleSchema.safeParse({ ...DEFAULT_STYLE, color: "neon" }).success).toBe(false);
    expect(cafeStyleSchema.safeParse({ ...DEFAULT_STYLE, tagline: "a".repeat(61) }).success).toBe(false);
    expect(cafeStyleSchema.safeParse({ ...DEFAULT_STYLE, highlights: ["a", "b", "c", "d"] }).success).toBe(false);
  });
});

describe("limitToPlan", () => {
  const branding = { color: "cielo", seal: "cup", tagline: "Hola", highlights: ["wifi"], logoUrl: "https://x/logo.webp", page: { ...DEFAULT_PAGE, template: "cartel" } } as const;

  it("lo que el nivel no incluye sale normal", () => {
    const all = { ...branding, highlights: [...branding.highlights] };
    expect(limitToPlan(all, { features: ["logo", "tagline"] })).toEqual({ ...DEFAULT_STYLE, tagline: "Hola", logoUrl: branding.logoUrl });
    expect(limitToPlan(all, { features: [] })).toEqual({ ...DEFAULT_STYLE, logoUrl: null });
    expect(limitToPlan(all, { features: ["logo", "tagline", "color", "seal", "highlights", "custom_page"] })).toEqual(all);
  });
});

describe("destacados", () => {
  it("se marcan en orden y hasta 3", () => {
    expect(toggleHighlight(["wifi"], "terrace")).toEqual(["wifi", "terrace"]);
    expect(toggleHighlight(["wifi", "terrace"], "wifi")).toEqual(["terrace"]);
    expect(toggleHighlight(["a", "b", "c"], "d")).toEqual(["a", "b", "c"]);
  });

  it("se separan de los demás e ignoran lo que ya no tiene", () => {
    const items = [{ key: "wifi" }, { key: "terrace" }, { key: "card" }];
    expect(splitHighlights(items, ["terrace", "parking", "wifi"])).toEqual({
      best: [{ key: "terrace" }, { key: "wifi" }],
      rest: [{ key: "card" }],
    });
  });
});

describe("logotipo", () => {
  it("solo acepta archivos de la carpeta de la cafetería", () => {
    expect(isLogoPathOf("c1", "cafe/c1/logo-1.webp")).toBe(true);
    expect(isLogoPathOf("c1", "cafe/c2/logo-1.webp")).toBe(false);
    expect(isLogoPathOf("c1", "cafe/c1/../c2/x.webp")).toBe(false);
  });

  it("llena con uno cuadrado y muestra completo uno alargado", () => {
    expect(suggestLogoFit(500, 520)).toBe("fill");
    expect(suggestLogoFit(800, 200)).toBe("fit");
    expect(placeLogo(200, 100, "fill", 100)).toEqual({ x: -50, y: 0, width: 200, height: 100 });
    const p = placeLogo(300, 400, "fit", 100);
    expect(Math.hypot(p.width, p.height)).toBeCloseTo(92);
    expect(p.x * 2 + p.width).toBeCloseTo(100);
  });
});

describe("describeStyle", () => {
  it("resume logotipo, color y frase", () => {
    expect(describeStyle({ logoUrl: null, color: "bosque", tagline: "" })).toBe("Sin logotipo · Bosque");
    expect(describeStyle({ logoUrl: "x", color: "matcha", tagline: "Sin prisa" })).toBe("Con logotipo · Matcha · «Sin prisa»");
  });
});
