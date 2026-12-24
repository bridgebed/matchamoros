import { moveKey } from "@/shared/lib/collections";
import { describe, expect, it } from "vitest";
import { attributeInputSchema, findSameLabel, moodInputSchema, newKey, orderedAttributes, orderedCategories, sortByKeys } from "./catalogs";

describe("newKey", () => {
  it("sale del nombre y evita las que ya existen", () => {
    expect(newKey("Música en vivo", [])).toBe("musica_en_vivo");
    expect(newKey("Wifi", ["wifi", "wifi_2"])).toBe("wifi_3");
  });
  it("siempre empieza con letra, como pide la base", () => {
    for (const label of ["24 horas", "¡!", "🐶"]) expect(newKey(label, [])).toMatch(/^[a-z][a-z0-9_]*$/);
  });
});

describe("findSameLabel", () => {
  const items = [{ key: "te", label: "Té" }];
  it("encuentra repetidos aunque cambien acentos o mayúsculas, sin contarse a sí mismo", () => {
    expect(findSameLabel(items, " TE ")?.key).toBe("te");
    expect(findSameLabel(items, "Té", "te")).toBeUndefined();
  });
});

describe("orden", () => {
  const order = ["a", "x", "b", "c"];
  it("mueve solo entre los del mismo grupo", () => {
    expect(moveKey(order, ["a", "b", "c"], "b", -1)).toEqual(["b", "x", "a", "c"]);
    expect(moveKey(order, ["a", "b", "c"], "b", 1)).toEqual(["a", "x", "c", "b"]);
  });
  it("en la orilla no hace nada", () => {
    expect(moveKey(order, ["a", "b", "c"], "a", -1)).toEqual(order);
    expect(moveKey(order, ["a", "b", "c"], "c", 1)).toEqual(order);
  });
  it("junta los grupos y deja lo desconocido al final", () => {
    expect(orderedAttributes([{ group: "a", n: 1 }, { group: "b", n: 2 }, { group: "a", n: 3 }]).map((x) => x.n)).toEqual([1, 3, 2]);
    const categories = [
      { key: "bebidas", parentKey: null },
      { key: "comida", parentKey: null },
      { key: "pan", parentKey: "comida" },
      { key: "te", parentKey: "bebidas" },
    ];
    expect(orderedCategories(categories).map((c) => c.key)).toEqual(["bebidas", "te", "comida", "pan"]);
    expect(sortByKeys([{ key: "nuevo" }, { key: "b" }, { key: "a" }], ["a", "b"]).map((x) => x.key)).toEqual(["a", "b", "nuevo"]);
  });
});

describe("moodInputSchema", () => {
  it("pide un emoji de verdad", () => {
    const ok = (emoji: string) => moodInputSchema.safeParse({ label: "Feliz", emoji }).success;
    expect(["😊", "🗣️", "👩‍💻"].map(ok)).toEqual([true, true, true]);
    expect(["", ":)", "feliz"].map(ok)).toEqual([false, false, false]);
  });
});

describe("attributeInputSchema", () => {
  const input = { label: "Ruido", group: "ambiente", type: "enum" as const };
  it("pide dos opciones distintas cuando es de elegir", () => {
    expect(attributeInputSchema.safeParse({ ...input, options: ["bajo"] }).success).toBe(false);
    expect(attributeInputSchema.safeParse({ ...input, options: ["bajo", "Bajo"] }).success).toBe(false);
    expect(attributeInputSchema.safeParse({ ...input, options: ["bajo", "alto"] }).success).toBe(true);
  });
});
