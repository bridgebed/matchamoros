import { describe, expect, it } from "vitest";
import { allBlocks, cafePageSchema, DEFAULT_PAGE, describePage, storedPageSchema } from "./page";

describe("cafePageSchema", () => {
  const link = (linkUrl: string) => cafePageSchema.safeParse({ ...DEFAULT_PAGE, linkUrl });

  it("completa el enlace y solo acepta páginas web", () => {
    expect(link("wa.me/528681234567").data?.linkUrl).toBe("https://wa.me/528681234567");
    expect(link("https://ejemplo.com/pedidos").success).toBe(true);
    expect(link("").data?.linkUrl).toBe("");
    for (const bad of ["javascript:alert(1)", "data:text/html,x", "no es un enlace", "https://"]) expect(link(bad).success).toBe(false);
  });

  it("al guardar rechaza lo inválido", () => {
    expect(cafePageSchema.safeParse({ ...DEFAULT_PAGE, template: "otra" }).success).toBe(false);
    expect(cafePageSchema.safeParse({ ...DEFAULT_PAGE, blocks: ["otro"] }).success).toBe(false);
    expect(cafePageSchema.safeParse({ ...DEFAULT_PAGE, storyText: "a".repeat(601) }).success).toBe(false);
  });
});

describe("storedPageSchema", () => {
  it("conserva el orden e ignora bloques repetidos o retirados", () => {
    expect(storedPageSchema.parse({ template: "cartel", blocks: ["menu", "viejo", "hours", "menu"], linkUrl: "javascript:x" })).toEqual({
      ...DEFAULT_PAGE,
      template: "cartel",
      blocks: ["menu", "hours"],
    });
  });

  it("aguanta cualquier cosa guardada y respeta una página sin bloques", () => {
    for (const bad of [undefined, null, "x", [], { blocks: "menu" }]) expect(storedPageSchema.parse(bad)).toEqual(DEFAULT_PAGE);
    expect(storedPageSchema.parse({ blocks: [] }).blocks).toEqual([]);
  });
});

describe("allBlocks", () => {
  it("pone los visibles primero y no pierde ninguno", () => {
    expect(allBlocks(["menu", "story"])).toEqual(["menu", "story", "loyalty", "happenings", "about", "hours", "gallery", "link"]);
  });
});

describe("describePage", () => {
  it("dice la plantilla y cuántos bloques lleva", () => {
    expect(describePage({ template: "cartel", blocks: DEFAULT_PAGE.blocks.slice(0, 1) })).toBe("Plantilla Cartel · 1 bloque");
  });
});
