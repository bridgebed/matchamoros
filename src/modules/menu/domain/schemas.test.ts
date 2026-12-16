import { describe, expect, it } from "vitest";
import { diffPrices, menuItemInputSchema } from "./schemas";

describe("diffPrices", () => {
  it("solo inserta precios nuevos o cambiados y detecta presentaciones quitadas", () => {
    const current = [
      { sizeLabel: "12 oz", priceMxn: 55 },
      { sizeLabel: "16 oz", priceMxn: 65 },
      { sizeLabel: "Único", priceMxn: 40 },
    ];
    const next = [
      { sizeLabel: "12 oz", priceMxn: 55 },
      { sizeLabel: "16 oz", priceMxn: 70 },
      { sizeLabel: "20 oz", priceMxn: 80 },
    ];
    expect(diffPrices(current, next)).toEqual({
      toInsert: [
        { sizeLabel: "16 oz", priceMxn: 70 },
        { sizeLabel: "20 oz", priceMxn: 80 },
      ],
      toRemove: ["Único"],
    });
  });
});

describe("menuItemInputSchema", () => {
  const base = { categoryKey: "espresso", name: "Latte" };

  it("acepta un producto de temporada válido", () => {
    const parsed = menuItemInputSchema.parse({
      ...base,
      availableFrom: "2026-12-01",
      availableUntil: "2027-01-06",
      prices: [{ sizeLabel: "12 oz", priceMxn: "65" }],
    });
    expect(parsed.prices[0].priceMxn).toBe(65);
  });

  it("rechaza fechas invertidas y presentaciones repetidas", () => {
    expect(menuItemInputSchema.safeParse({ ...base, availableFrom: "2027-01-06", availableUntil: "2026-12-01" }).success).toBe(false);
    expect(
      menuItemInputSchema.safeParse({
        ...base,
        prices: [
          { sizeLabel: "12 oz", priceMxn: 1 },
          { sizeLabel: "12 OZ", priceMxn: 2 },
        ],
      }).success,
    ).toBe(false);
  });
});
