import { describe, expect, it } from "vitest";
import { branchOptions, brandNameFor, describeBranches, type BranchCafe, type BrandByCafe } from "./brand";

const cafe = (id: string, name: string, instagram: string | null = null): BranchCafe => ({ id, name, instagram, neighborhood: null });

describe("brandNameFor", () => {
  it("quita lo que distingue a la sucursal", () => {
    expect(brandNameFor("Coralillo Café (Centro Histórico)", "Coralillo Café")).toBe("Coralillo Café");
    expect(brandNameFor("LaChoco (Matriz)", "LaChoco (Suc. Sexta Avenida)")).toBe("LaChoco");
  });
  it("no se queda sin nombre", () => {
    expect(brandNameFor("(Centro)", "Otra cafetería")).toBe("(Centro)");
  });
});

describe("branchOptions", () => {
  const coralillo = cafe("1", "Coralillo Café");
  const centro = cafe("2", "Coralillo Café (Centro Histórico)");
  const none: BrandByCafe = new Map();
  const hints = (c: BranchCafe, ...others: BranchCafe[]) => branchOptions(c, [c, ...others], none).suggestions.map((s) => s.hint);

  it("sugiere las de nombre parecido", () => {
    expect(hints(coralillo, centro, cafe("3", "Tazza Café"))).toEqual(["Nombre parecido"]);
    expect(hints(cafe("1", "Butter House"), cafe("2", "Butter House Valle Alto"))).toEqual(["Nombre parecido"]);
  });
  it("sugiere las que comparten Instagram, aunque esté escrito distinto", () => {
    expect(hints(cafe("1", "Uno", "@LaChoco"), cafe("2", "Dos", "lachoco"))).toEqual(["Mismo Instagram"]);
  });
  it("no sugiere por palabras sueltas ni por no tener Instagram", () => {
    expect(hints(cafe("1", "Café"), cafe("2", "Café del Centro"))).toEqual([]);
    expect(hints(cafe("1", "Coralillo"), cafe("2", "Coralillos"))).toEqual([]);
  });
  it("resume lo ligado y lo que falta revisar", () => {
    const summary = (brands: BrandByCafe, ...cafes: BranchCafe[]) => describeBranches(branchOptions(coralillo, cafes, brands));
    const brand = { id: "m", name: "Coralillo Café" };
    expect(summary(new Map([["1", brand], ["2", brand]]), centro)).toBe("Ligada con Coralillo Café (Centro Histórico)");
    expect(summary(none, centro)).toBe("Podría ir con Coralillo Café (Centro Histórico)");
    expect(summary(none, cafe("3", "Tazza Café"))).toBe("Liga las cafeterías de la misma marca");
  });
  it("separa las ligadas de las que se pueden ligar", () => {
    const brand = { id: "m", name: "Coralillo Café" };
    const other = cafe("3", "Tazza Café");
    const options = branchOptions(coralillo, [coralillo, centro, other], new Map([["1", brand], ["2", brand], ["3", { id: "x", name: "Tazza" }]]));
    expect(options).toEqual({ brand, branches: [centro], suggestions: [], others: [other] });
  });
});
