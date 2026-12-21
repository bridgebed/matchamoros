import { describe, expect, it } from "vitest";
import { mapFillColor } from "./map-theme";

describe("mapFillColor", () => {
  it("pinta agua, áreas verdes y edificios con la paleta", () => {
    expect(mapFillColor("water")).toBe("#b0c5c8");
    expect(mapFillColor("park")).toBe("#cfdcc8");
    expect(mapFillColor("landcover_wood")).toBe("#cfdcc8");
    expect(mapFillColor("building")).toBe("#e6dccb");
  });

  it("deja igual las capas que no reconoce", () => {
    expect(mapFillColor("aeroway_fill")).toBeNull();
  });
});
