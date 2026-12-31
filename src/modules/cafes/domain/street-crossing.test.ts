import { describe, expect, it } from "vitest";
import { locateOnStreet, type Line } from "./street-crossing";

const line = (...points: [number, number][]): Line => points.map(([lat, lng]) => ({ lat, lng }));

const avenue = [line([25.84, -97.5], [25.86, -97.5])];
const north = [line([25.85, -97.51], [25.85, -97.49])];
const south = [line([25.848, -97.51], [25.848, -97.49])];

describe("locateOnStreet", () => {
  it("se queda a media cuadra entre las dos calles", () => {
    const point = locateOnStreet(avenue, [north, south])!;
    expect(point.lat).toBeCloseTo(25.849, 6);
    expect(point.lng).toBeCloseTo(-97.5, 6);
  });

  it("acepta una calle que llega a unos metros de la avenida", () => {
    const short = [line([25.85, -97.51], [25.85, -97.5002])];
    expect(locateOnStreet(avenue, [short, south])!.lat).toBeCloseTo(25.849, 4);
  });

  it("entre calles repetidas elige las de la misma cuadra", () => {
    const repeated = [...south, line([25.8595, -97.51], [25.8595, -97.49])];
    expect(locateOnStreet(avenue, [north, repeated])!.lat).toBeCloseTo(25.849, 6);
  });

  it("con una sola calle usa la esquina", () => {
    expect(locateOnStreet(avenue, [north])!.lat).toBeCloseTo(25.85, 6);
    expect(locateOnStreet(avenue, [[], south])!.lat).toBeCloseTo(25.848, 6);
  });

  it("sin cruce no inventa un punto", () => {
    const far = [line([25.85, -97.45], [25.85, -97.44])];
    expect(locateOnStreet(avenue, [far])).toBeNull();
    expect(locateOnStreet([], [north, south])).toBeNull();
  });
});
