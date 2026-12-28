import { describe, expect, it } from "vitest";
import { rankFilters, rankTerms, toCountableSearch, type DailySearch } from "./search-stats";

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

describe("rankTerms y rankFilters", () => {
  const searches: DailySearch[] = [
    { event: "empty", term: "chai", total: 1 },
    { event: "empty", term: "horchata", total: 2 },
    { event: "empty", term: "chai", total: 4 },
    { event: "filter", term: "abierto", total: 3 },
    { event: "filter", term: "amenidad-borrada", total: 9 },
  ];

  it("junta los días y ordena de más a menos", () => {
    expect(rankTerms(searches, "empty").map((t) => [t.term, t.total])).toEqual([["chai", 5], ["horchata", 2]]);
  });

  it("nombra los filtros y omite los que ya no existen", () => {
    expect(rankFilters(searches, [{ id: "abierto", label: "Abierto ahora" }])).toEqual([{ term: "abierto", label: "Abierto ahora", total: 3 }]);
  });
});
