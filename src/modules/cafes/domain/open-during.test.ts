import { describe, expect, it } from "vitest";
import type { LocalMoment, OpeningShift, SpecialDay } from "./hours";
import { isOpenDuring } from "./open-during";

const friday: LocalMoment = { date: "2027-01-01", weekday: 5, minutes: 0 };
const range = (opensAt: string, closesAt: string) => ({ opensAt, closesAt });
const shift = (weekday: number, opensAt: string, closesAt: string) => ({ weekday, opensAt, closesAt }) as OpeningShift;
const check = (shifts: OpeningShift[], from: string, to: string, special: SpecialDay[] = []) => ({
  all: isOpenDuring(shifts, special, friday, range(from, to), "all"),
  some: isOpenDuring(shifts, special, friday, range(from, to), "some"),
});
const BOTH = { all: true, some: true };
const ONLY_SOME = { all: false, some: true };
const NEITHER = { all: false, some: false };

describe("isOpenDuring", () => {
  it("distingue todo el rango, un rato y nada", () => {
    const shifts = [shift(5, "08:00", "20:00")];
    expect(check(shifts, "18:00", "20:00")).toEqual(BOTH);
    expect(check(shifts, "19:00", "21:00")).toEqual(ONLY_SOME);
    expect(check(shifts, "20:00", "22:00")).toEqual(NEITHER);
    expect(check([shift(4, "08:00", "20:00")], "18:00", "20:00")).toEqual(NEITHER);
  });

  it("cerrar en medio no es todo el rango, pero dos turnos pegados sí", () => {
    expect(check([shift(5, "08:00", "13:00"), shift(5, "16:00", "21:00")], "12:00", "17:00")).toEqual(ONLY_SOME);
    expect(check([shift(5, "14:00", "21:00"), shift(5, "08:00", "14:00")], "12:00", "17:00")).toEqual(BOTH);
  });

  it("cuenta los turnos y rangos que cruzan la medianoche", () => {
    expect(check([shift(5, "18:00", "01:00")], "22:00", "01:00")).toEqual(BOTH);
    expect(check([shift(5, "18:00", "01:00")], "23:00", "02:00")).toEqual(ONLY_SOME);
    expect(check([shift(4, "18:00", "01:00")], "00:00", "01:00")).toEqual(BOTH);
    expect(check([shift(6, "00:00", "03:00")], "23:00", "02:00")).toEqual(ONLY_SOME);
  });

  it("trata el cierre de las 23:59 como medianoche", () => {
    expect(check([shift(5, "08:00", "23:59")], "22:00", "00:00")).toEqual(BOTH);
    expect(check([shift(5, "00:00", "23:59"), shift(6, "00:00", "23:59")], "22:00", "02:00")).toEqual(BOTH);
  });

  it("un día especial sustituye al horario semanal", () => {
    const shifts = [shift(5, "08:00", "20:00")];
    const day = (ranges: SpecialDay["ranges"]): SpecialDay[] => [{ date: "2027-01-01", ranges, note: null }];
    expect(check(shifts, "10:00", "12:00", day([]))).toEqual(NEITHER);
    expect(check(shifts, "10:00", "14:00", day([range("12:00", "18:00")]))).toEqual(ONLY_SOME);
    expect(check([], "13:00", "14:00", day([range("12:00", "18:00")]))).toEqual(BOTH);
  });
});
