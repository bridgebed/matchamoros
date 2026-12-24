import { describe, expect, it } from "vitest";
import { cardSlots, clampMidAt, DEFAULT_PROGRAM, describeMovement, describeProgram, formatCode, formatCountdown, parseCode, programInputSchema, programTerms } from ".";

describe("programInputSchema", () => {
  const input = { ...DEFAULT_PROGRAM, reward: " Latte " };

  it("limpia textos y montos vacíos", () => {
    expect(programInputSchema.parse({ ...input, tagline: "", minPurchase: "" })).toMatchObject({ reward: "Latte", tagline: null, minPurchase: null });
    expect(programInputSchema.parse({ ...input, minPurchase: "50" }).minPurchase).toBe(50);
  });

  it("pide el premio y respeta los límites de la meta", () => {
    expect(programInputSchema.safeParse({ ...input, reward: " " }).success).toBe(false);
    expect(programInputSchema.safeParse({ ...input, goal: 3 }).success).toBe(false);
    expect(programInputSchema.safeParse({ ...input, goal: 13 }).success).toBe(false);
  });

  it("el segundo premio necesita texto y va antes del final", () => {
    expect(programInputSchema.safeParse({ ...input, midAt: 4, midReward: "" }).success).toBe(false);
    expect(programInputSchema.safeParse({ ...input, midAt: 8, midReward: "Galleta" }).success).toBe(false);
    expect(programInputSchema.parse({ ...input, midAt: 4, midReward: "Galleta" }).midReward).toBe("Galleta");
  });

  it("sin segundo premio no guarda su texto", () => {
    expect(programInputSchema.parse({ ...input, midAt: null, midReward: "Galleta" }).midReward).toBeNull();
  });
});

describe("tarjeta", () => {
  it("marca los sellos puestos y dónde hay premio", () => {
    const slots = cardSlots({ goal: 5, stamps: 2, midAt: 3 });
    expect(slots.map((s) => s.filled)).toEqual([true, true, false, false, false]);
    expect(slots.filter((s) => s.prize).map((s) => s.number)).toEqual([3, 5]);
  });

  it("ajusta la visita del segundo premio al bajar la meta", () => {
    expect(clampMidAt(6, 5)).toBe(4);
    expect(clampMidAt(2, 5)).toBe(2);
  });

  it("describe premios y condiciones", () => {
    expect(describeProgram({ goal: 8, reward: "Latte", midAt: 4, midReward: "Galleta" })).toBe("Junta 8 visitas: Latte. A la 4.ª: Galleta.");
    expect(programTerms({ minPurchase: 50, doubleWeekday: 2 })).toEqual(["Compra mínima de $50", "Doble sello los martes"]);
    expect(programTerms({ minPurchase: null, doubleWeekday: null })).toEqual([]);
  });

  it("describe los movimientos", () => {
    expect(describeMovement({ kind: "stamp", label: null, times: 2, customer: "Ana" })).toBe("Doble sello a Ana");
    expect(describeMovement({ kind: "undone", label: null, times: 1, customer: "Ana" })).toBe("Sello deshecho a Ana");
    expect(describeMovement({ kind: "reward", label: "Latte", times: 1, customer: "Ana" })).toBe("Premio a Ana: Latte");
  });
});

describe("código", () => {
  it("acepta el código como se dicta o se lee", () => {
    expect(parseCode(" k7m 4q2 ")).toBe("K7M4Q2");
    expect(parseCode("K7M-4Q2")).toBe("K7M4Q2");
  });

  it("rechaza otros códigos QR y letras que no se usan", () => {
    for (const text of ["", "K7M4Q", "https://matchamoros.app", "K7M4Q0", "K7M4QI", "K7M4QL", "K7M4QO"]) expect(parseCode(text)).toBeNull();
  });

  it("lo muestra en dos grupos y cuenta el tiempo", () => {
    expect(formatCode("K7M4Q2")).toBe("K7M 4Q2");
    expect(formatCountdown(185_000)).toBe("3:05");
    expect(formatCountdown(-5)).toBe("0:00");
  });
});
