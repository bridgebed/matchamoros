import { describe, expect, it } from "vitest";
import { menuItemInputSchema } from "./schemas";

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
