import { afterEach, describe, expect, it, vi } from "vitest";
import { getMyLocation, refineMyLocation } from "./my-location";

type Answer = { code: number } | { latitude: number; longitude: number; accuracy: number };

/** Simula el navegador: una respuesta con GPS y otra con la ubicación aproximada. */
function stubGeolocation(precise: Answer, coarse: Answer) {
  const getCurrentPosition = vi.fn((ok: (p: unknown) => void, fail: (e: unknown) => void, options: PositionOptions) => {
    const answer = options.enableHighAccuracy ? precise : coarse;
    if ("code" in answer) fail(answer);
    else ok({ coords: answer });
  });
  vi.stubGlobal("navigator", { geolocation: { getCurrentPosition } });
  return getCurrentPosition;
}

const HERE = { latitude: 25.87, longitude: -97.5, accuracy: 12 };

describe("getMyLocation", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("usa el GPS si responde", async () => {
    const calls = stubGeolocation(HERE, { code: 2 });
    expect(await getMyLocation()).toEqual({ ok: true, point: { lat: 25.87, lng: -97.5 }, accuracyM: 12 });
    expect(calls).toHaveBeenCalledTimes(1);
  });

  it("si el GPS tarda o falla, usa la aproximada", async () => {
    for (const code of [2, 3]) {
      stubGeolocation({ code }, { ...HERE, accuracy: 900 });
      expect(await getMyLocation()).toMatchObject({ ok: true, accuracyM: 900 });
    }
  });

  it("sin permiso no insiste y lo distingue de no encontrarla", async () => {
    const calls = stubGeolocation({ code: 1 }, HERE);
    expect(await getMyLocation()).toEqual({ ok: false, reason: "denied" });
    expect(calls).toHaveBeenCalledTimes(1);
    stubGeolocation({ code: 3 }, { code: 3 });
    expect(await getMyLocation()).toEqual({ ok: false, reason: "unavailable" });
  });

  it("avisa si el navegador no comparte ubicación", async () => {
    vi.stubGlobal("navigator", {});
    expect(await getMyLocation()).toEqual({ ok: false, reason: "unsupported" });
  });
});

describe("refineMyLocation", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("solo avisa cuando mejora y termina con buena precisión", async () => {
    const clearWatch = vi.fn();
    let emit: (accuracy: number) => void = () => undefined;
    const watchPosition = vi.fn((ok: (p: unknown) => void) => {
      emit = (accuracy) => ok({ coords: { ...HERE, accuracy } });
      return 7;
    });
    vi.stubGlobal("navigator", { geolocation: { watchPosition, clearWatch } });
    const seen: number[] = [];
    const done = refineMyLocation(40, (_, accuracy) => seen.push(accuracy), new AbortController().signal);
    [60, 20, 25, 6].forEach((a) => emit(a));
    await done;
    expect(seen).toEqual([20, 6]);
    expect(clearWatch).toHaveBeenCalledWith(7);
  });

  it("si ya era precisa no enciende el GPS", async () => {
    const watchPosition = vi.fn();
    vi.stubGlobal("navigator", { geolocation: { watchPosition } });
    await refineMyLocation(5, () => undefined, new AbortController().signal);
    expect(watchPosition).not.toHaveBeenCalled();
  });
});
