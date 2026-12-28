import { describe, expect, it } from "vitest";
import { planMenuCopy } from "./copy";
import type { ExistingMenuItem } from "./import";

const item = (id: string, name: string, price?: number): ExistingMenuItem => ({
  id, name, categoryKey: "espresso", description: null, tags: [], isAvailable: true, availableFrom: null, availableUntil: null,
  prices: price === undefined ? [] : [{ sizeLabel: "Único", priceMxn: price }],
});
const plan = (source: ExistingMenuItem[], target: ExistingMenuItem[]) =>
  planMenuCopy(source, target).map((i) => [i.id, i.name, i.prices[0]?.priceMxn]);

describe("planMenuCopy", () => {
  it("crea los que faltan y actualiza los que se llaman igual", () => {
    expect(plan([item("a", "Café Latte", 60), item("b", "Moka", 70)], [item("x", "cafe latte", 50), item("y", "Té", 40)])).toEqual([
      ["x", "Café Latte", 60],
      [undefined, "Moka", 70],
    ]);
  });
  it("no borra un precio porque la otra sucursal no lo tenga", () => {
    expect(plan([item("a", "Latte")], [item("x", "Latte", 50)])).toEqual([["x", "Latte", 50]]);
  });
  it("no guarda dos veces el mismo producto si el nombre se repite", () => {
    expect(plan([item("a", "Latte", 60), item("b", "Latte", 65)], [item("x", "Latte", 50)])).toEqual([
      ["x", "Latte", 60],
      [undefined, "Latte", 65],
    ]);
  });
});
