import { describe, expect, it } from "vitest";
import { formatMxn, priceLevelLabel } from "./money";

describe("formatMxn", () => {
  it("muestra centavos solo cuando los hay", () => {
    expect([65, 45.5, 1234, 0].map(formatMxn)).toEqual(["$65", "$45.50", "$1,234", "$0"]);
  });
});

describe("priceLevelLabel", () => {
  it("un signo por nivel", () => {
    expect([null, 1, 4].map(priceLevelLabel)).toEqual([null, "$", "$$$$"]);
  });
});
