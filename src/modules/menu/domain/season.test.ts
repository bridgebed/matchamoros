import { describe, expect, it } from "vitest";
import { isInSeason, isSeasonal } from "./season";

const season = { availableFrom: "2026-12-01", availableUntil: "2026-12-24" };
const always = { availableFrom: null, availableUntil: null };

describe("temporada", () => {
  it("incluye el primer y el último día", () => {
    expect(["2026-11-30", "2026-12-01", "2026-12-24", "2026-12-25"].map((d) => isInSeason(season, d))).toEqual([false, true, true, false]);
  });

  it("sin fechas está siempre y no es de temporada", () => {
    expect(isInSeason(always, "2026-12-24")).toBe(true);
    expect(isSeasonal(always)).toBe(false);
    expect(isSeasonal({ ...always, availableUntil: "2026-12-24" })).toBe(true);
  });
});
