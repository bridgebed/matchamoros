import { describe, expect, it } from "vitest";
import {
  isOpenAt,
  isOpenAtMoment,
  parseTime,
  toLocalMoment,
  type OpeningShift,
} from "./hours";

const TZ = "America/Matamoros";

describe("parseTime", () => {
  it("convierte HH:MM a minutos", () => {
    expect(parseTime("00:00")).toBe(0);
    expect(parseTime("08:30")).toBe(510);
    expect(parseTime("23:59")).toBe(1439);
  });

  it("rechaza formatos inválidos", () => {
    expect(() => parseTime("8:30")).toThrow();
    expect(() => parseTime("24:00")).toThrow();
  });
});

describe("isOpenAtMoment", () => {
  const weekday: OpeningShift[] = [
    { weekday: 1, opensAt: "08:00", closesAt: "14:00" },
    { weekday: 1, opensAt: "17:00", closesAt: "22:00" },
  ];

  it("respeta turnos partidos", () => {
    expect(isOpenAtMoment(weekday, { date: "", weekday: 1, minutes: 9 * 60 })).toBe(true);
    expect(isOpenAtMoment(weekday, { date: "", weekday: 1, minutes: 15 * 60 })).toBe(false);
    expect(isOpenAtMoment(weekday, { date: "", weekday: 1, minutes: 18 * 60 })).toBe(true);
  });

  it("la hora de cierre ya cuenta como cerrado", () => {
    expect(isOpenAtMoment(weekday, { date: "", weekday: 1, minutes: 14 * 60 })).toBe(false);
  });

  it("otro día sin turnos está cerrado", () => {
    expect(isOpenAtMoment(weekday, { date: "", weekday: 2, minutes: 9 * 60 })).toBe(false);
  });

  it("maneja turnos que cruzan la medianoche, incluso de sábado a domingo", () => {
    const lateNight: OpeningShift[] = [{ weekday: 6, opensAt: "18:00", closesAt: "01:00" }];
    expect(isOpenAtMoment(lateNight, { date: "", weekday: 6, minutes: 23 * 60 })).toBe(true);
    expect(isOpenAtMoment(lateNight, { date: "", weekday: 0, minutes: 30 })).toBe(true);
    expect(isOpenAtMoment(lateNight, { date: "", weekday: 0, minutes: 90 })).toBe(false);
  });
});

describe("isOpenAt con zona horaria", () => {
  it("usa la hora local de Matamoros (UTC-6 en diciembre)", () => {
    // 2026-12-14 15:00 UTC = lunes 09:00 en Matamoros
    const date = new Date("2026-12-14T15:00:00Z");
    expect(toLocalMoment(date, TZ)).toEqual({ date: "2026-12-14", weekday: 1, minutes: 9 * 60 });
    expect(isOpenAt([{ weekday: 1, opensAt: "08:00", closesAt: "12:00" }], date, TZ)).toBe(true);
  });
});
