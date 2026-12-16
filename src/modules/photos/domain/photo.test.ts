import { describe, expect, it } from "vitest";
import { buildPhotoPath, fitWithin } from "./photo";

describe("fitWithin", () => {
  it("reduce fotos grandes conservando proporción y no agranda las chicas", () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3024, 4032)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
});

describe("buildPhotoPath", () => {
  it("usa la extensión según el formato", () => {
    expect(buildPhotoPath("cafe", "c1", "p1", "image/webp")).toBe("cafe/c1/p1.webp");
    expect(buildPhotoPath("cafe", "c1", "p1", "image/jpeg")).toBe("cafe/c1/p1.jpg");
  });
});
