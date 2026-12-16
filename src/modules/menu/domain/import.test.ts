import { describe, expect, it } from "vitest";
import { parseMenuImportText, planMenuImport, type ExistingMenuItem, type ImportCategory } from "./import";

const categories: ImportCategory[] = [
  { key: "bebidas", label: "Bebidas", parentKey: null },
  { key: "espresso", label: "Espresso y con leche", parentKey: "bebidas" },
  { key: "filtrado", label: "Métodos y filtrados", parentKey: "bebidas" },
  { key: "frias", label: "Bebidas frías", parentKey: "bebidas" },
  { key: "te_matcha", label: "Té y matcha", parentKey: "bebidas" },
  { key: "otras_bebidas", label: "Otras bebidas", parentKey: "bebidas" },
  { key: "comida", label: "Comida", parentKey: null },
  { key: "salado", label: "Salado", parentKey: "comida" },
  { key: "postres", label: "Postres y pan", parentKey: "comida" },
];

const existing: ExistingMenuItem[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Matcha Latte",
    categoryKey: "te_matcha",
    description: "Con leche de avena",
    tags: ["avena"],
    isAvailable: true,
    availableFrom: null,
    availableUntil: null,
    prices: [{ sizeLabel: "Único", priceMxn: 75 }],
  },
];

const rows = [
  { name: "Latte", category: "espresso", prices: [{ size: "Chico", price: 55 }, { size: "Grande", price: "$65" }] },
  { name: "Cold brew", category: "Bebidas frías", price: 60 },
  { name: "Rol de canela", category: "panadería", price: "45.50" },
  { name: "Chilaquiles", category: null, price: 120 },
  { name: "matcha latte", category: "te_matcha", price: 80 },
  { name: "Matcha latte ", category: "te_matcha", price: 80 },
  { name: "Cosa rara", category: "xyz", price: 10 },
  { name: "Americano", category: "espresso", price: 40 },
  { name: "" },
];

describe("planMenuImport", () => {
  const plan = planMenuImport(rows, existing, categories);
  const at = (i: number) => plan[i];

  it("crea con categoría exacta, por nombre de categoría o deducida", () => {
    expect(at(0)).toMatchObject({ action: "create", input: { categoryKey: "espresso", prices: [{ sizeLabel: "Chico", priceMxn: 55 }, { sizeLabel: "Grande", priceMxn: 65 }] } });
    expect(at(1)).toMatchObject({ action: "create", input: { categoryKey: "frias", prices: [{ sizeLabel: "Único", priceMxn: 60 }] }, warnings: [] });
    expect(at(2)).toMatchObject({ action: "create", input: { categoryKey: "postres", prices: [{ priceMxn: 45.5 }] } });
    const roll = at(2);
    expect(roll.action === "create" && roll.warnings[0]).toContain("deducida");
    expect(at(3)).toMatchObject({ action: "create", input: { categoryKey: "salado" } });
  });

  it("actualiza precios de lo que ya existe, conservando lo demás", () => {
    expect(at(4)).toMatchObject({
      action: "update",
      name: "Matcha Latte",
      input: { id: existing[0].id, description: "Con leche de avena", tags: ["avena"], prices: [{ sizeLabel: "Único", priceMxn: 80 }] },
      changes: ["Único: $75 → $80"],
    });
  });

  it("salta repetidos, categorías desconocidas y filas inválidas", () => {
    expect(at(5)).toMatchObject({ action: "skip", reason: "Repetido en la lista" });
    expect(at(6)).toMatchObject({ action: "skip", reason: "No supe en qué categoría va" });
    expect(at(8)).toMatchObject({ action: "skip" });
  });

  it("conserva las presentaciones que no vienen en la lista", () => {
    const twoSizes = [{ ...existing[0], prices: [{ sizeLabel: "Chico", priceMxn: 60 }, { sizeLabel: "Grande", priceMxn: 75 }] }];
    const [p] = planMenuImport([{ name: "Matcha latte", prices: [{ size: "Grande", price: 80 }] }], twoSizes, categories);
    expect(p).toMatchObject({
      action: "update",
      input: { prices: [{ sizeLabel: "Grande", priceMxn: 80 }, { sizeLabel: "Chico", priceMxn: 60 }] },
      changes: ["Grande: $75 → $80"],
    });
  });

  it("sin cambios de precio no hace nada", () => {
    const again = planMenuImport([{ name: "Matcha latte", price: 75 }], existing, categories);
    expect(again[0]).toMatchObject({ action: "skip", reason: "Ya está en el menú, sin cambios de precio" });
  });

  it("acepta {menu: [...]}", () => {
    expect(parseMenuImportText('{"menu":[{"name":"A"}]}')).toEqual({ rows: [{ name: "A" }] });
  });
});
