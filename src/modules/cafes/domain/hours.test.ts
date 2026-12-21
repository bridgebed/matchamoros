import { describe, expect, it } from "vitest";
import {
  closingTime,
  isOpenAt,
  isOpenAtMoment,
  nextOpening,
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

describe("closingTime y nextOpening", () => {
  // Lunes de 8 a 12 y de 16 a 20; viernes de 18 a 1.
  const shifts: OpeningShift[] = [
    { weekday: 1, opensAt: "08:00", closesAt: "12:00" },
    { weekday: 1, opensAt: "16:00", closesAt: "20:00" },
    { weekday: 5, opensAt: "18:00", closesAt: "01:00" },
  ];
  const at = (weekday: OpeningShift["weekday"], hours: number) => ({ date: "2026-12-21", weekday, minutes: hours * 60 });

  it("da el cierre del turno en curso, también pasada la medianoche", () => {
    expect(closingTime(shifts, at(1, 9))).toBe("12:00");
    expect(closingTime(shifts, at(5, 19))).toBe("01:00");
    expect(closingTime(shifts, at(6, 0))).toBe("01:00");
    expect(closingTime(shifts, at(1, 13))).toBeNull();
  });

  it("encuentra la próxima apertura", () => {
    expect(nextOpening(shifts, at(1, 13))).toEqual({ inDays: 0, weekday: 1, opensAt: "16:00" });
    expect(nextOpening(shifts, at(4, 13))).toEqual({ inDays: 1, weekday: 5, opensAt: "18:00" });
    expect(nextOpening(shifts, at(6, 13))).toEqual({ inDays: 2, weekday: 1, opensAt: "08:00" });
    // Solo abre los lunes y ya cerró: hasta el próximo lunes.
    expect(nextOpening(shifts.slice(0, 1), at(1, 13))).toEqual({ inDays: 7, weekday: 1, opensAt: "08:00" });
    expect(nextOpening([], at(1, 13))).toBeNull();
  });
});
