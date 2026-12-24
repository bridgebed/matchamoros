import { describe, expect, it } from "vitest";
import { includes, isFeatured, PLAN_FEATURES, planOf, UNLIMITED, withFeature, type PlanCatalog } from "./plan";

const basico = { key: "basico", label: "Básico", features: ["logo"] };
const plus = { key: "plus", label: "Plus", features: ["logo", "color"] };
const catalog: PlanCatalog = { plans: [basico, plus], assigned: new Map([["a", "plus"], ["b", "retirado"]]) };

describe("planOf", () => {
  it("da el asignado, o el primero si no tiene o ya no existe", () => {
    expect(planOf(catalog, "a")).toBe(plus);
    expect(planOf(catalog, "b")).toBe(basico);
    expect(planOf(catalog, "c")).toBe(basico);
  });

  it("sin niveles en la base no limita nada", () => {
    expect(planOf(null, "a")).toBe(UNLIMITED);
    expect(PLAN_FEATURES.every((f) => includes(planOf({ plans: [], assigned: new Map() }, "a"), f.key))).toBe(true);
  });
});

describe("isFeatured", () => {
  it("solo si su nivel lo incluye, y nunca sin niveles en la base", () => {
    const pro = { key: "pro", label: "Pro", features: ["promo_priority"] };
    const withPro = { plans: [basico, pro], assigned: new Map([["a", "pro"]]) };
    expect(isFeatured(withPro, "a")).toBe(true);
    expect(isFeatured(withPro, "b")).toBe(false);
    expect(isFeatured(null, "a")).toBe(false);
  });
});

describe("withFeature", () => {
  it("prende y apaga sin repetir ni perder claves desconocidas", () => {
    expect(withFeature(["logo", "futuro"], "color", true)).toEqual(["logo", "futuro", "color"]);
    expect(withFeature(["logo"], "logo", true)).toEqual(["logo"]);
    expect(withFeature(["logo", "futuro"], "logo", false)).toEqual(["futuro"]);
  });
});
