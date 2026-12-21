import { describe, expect, it } from "vitest";
import { fromLocalInputValue, greetingFor, isLocalInputValue, localMonthKey, toLocalInputValue } from "./datetime";

const TZ = "America/Matamoros";

describe("datetime", () => {
  it("convierte hora local de invierno (UTC-6) a UTC y de regreso", () => {
    const utc = fromLocalInputValue("2026-12-16T08:30", TZ);
    expect(utc.toISOString()).toBe("2026-12-16T14:30:00.000Z");
    expect(toLocalInputValue(utc, TZ)).toBe("2026-12-16T08:30");
  });

  it("respeta el horario de verano (UTC-5)", () => {
    const utc = fromLocalInputValue("2026-07-04T18:00", TZ);
    expect(utc.toISOString()).toBe("2026-07-04T23:00:00.000Z");
  });

  it("agrupa por mes local aunque en UTC ya sea otro mes", () => {
    expect(localMonthKey(new Date("2027-01-01T03:00:00Z"), TZ)).toBe("2026-12");
  });

  it("valida el formato del input", () => {
    expect(isLocalInputValue("2026-12-16T08:30")).toBe(true);
    expect(isLocalInputValue("16/12/2026")).toBe(false);
    expect(() => fromLocalInputValue("ayer", TZ)).toThrow();
  });
});

describe("greetingFor", () => {
  const tz = "America/Matamoros";
  it("saluda según la hora local", () => {
    expect(greetingFor(new Date("2026-12-20T14:00:00Z"), tz)).toBe("Buenos días"); // 8 am
    expect(greetingFor(new Date("2026-12-20T21:00:00Z"), tz)).toBe("Buenas tardes"); // 3 pm
    expect(greetingFor(new Date("2026-12-21T03:00:00Z"), tz)).toBe("Buenas noches"); // 9 pm
  });
});
