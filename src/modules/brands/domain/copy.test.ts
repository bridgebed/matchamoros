import { describe, expect, it } from "vitest";
import { describeCopy } from "./copy";

describe("describeCopy", () => {
  it("dice qué se copió y qué no estaba capturado", () => {
    expect(describeCopy(["logo", "menu"], ["logo", "menu"])).toBe("Se copió: Menú y Logotipo.");
    expect(describeCopy(["menu", "instagram"], ["menu"])).toBe("Se copió: Menú. Sin capturar en la otra: Instagram.");
  });
  it("avisa si no había nada", () => {
    expect(describeCopy(["menu"], [])).toBeNull();
  });
});
