import { describe, expect, it } from "vitest";
import { monthGrid, shiftMonth } from "./calendar";

describe("calendario", () => {
  it("empieza en lunes", () => {
    const grid = monthGrid("2026-12"); // El 1 de diciembre de 2026 es martes.
    expect(grid.slice(0, 2)).toEqual([null, "2026-12-01"]);
    expect(grid).toHaveLength(32);
  });
  it("cambia de año", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  });
});
