import { describe, expect, it } from "vitest";
import { toCountableSearch } from "./search-stats";

describe("toCountableSearch", () => {
  it("junta las formas de escribir lo mismo", () => {
    expect(toCountableSearch("  Café   de OLLA ")).toBe("cafe de olla");
  });

  it("acepta números cortos, como una calle", () => {
    expect(toCountableSearch("calle 6")).toBe("calle 6");
  });

  it.each(["", "ch", "x".repeat(41), "ana@correo.mx", "868 123 4567", "https://x.mx", "www.x.mx"])("no cuenta «%s»", (text) => {
    expect(toCountableSearch(text)).toBeNull();
  });
});
