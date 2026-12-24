import { describe, expect, it } from "vitest";
import { closingTime, hasScheduleToday, isOpenAtMoment, nextOpening, type LocalMoment, type OpeningShift, type SpecialDay } from "./hours";
import { specialDaysInputSchema } from "./schemas";
import { describeSpecialDay, holidaySuggestions, specialDayLabel, upcomingSpecialDays } from "./special-days";

// Todos los días de 8 a 20; el 24 cierra a las 15 y el 25 no abre.
const everyDay = ([0, 1, 2, 3, 4, 5, 6] as const).map((weekday): OpeningShift => ({ weekday, opensAt: "08:00", closesAt: "20:00" }));
const xmas: SpecialDay[] = [
  { date: "2026-12-24", ranges: [{ opensAt: "08:00", closesAt: "15:00" }], note: "Nochebuena" },
  { date: "2026-12-25", ranges: [], note: "Navidad" },
];
const thu24 = (hour: number): LocalMoment => ({ date: "2026-12-24", weekday: 4, minutes: hour * 60 });
const fri25 = (hour: number): LocalMoment => ({ date: "2026-12-25", weekday: 5, minutes: hour * 60 });

describe("días especiales y 'abierto ahora'", () => {
  it("el día especial manda sobre el horario semanal", () => {
    expect(isOpenAtMoment(everyDay, thu24(16))).toBe(true);
    expect(isOpenAtMoment(everyDay, thu24(14), xmas)).toBe(true);
    expect(isOpenAtMoment(everyDay, thu24(16), xmas)).toBe(false);
    expect(isOpenAtMoment(everyDay, fri25(12), xmas)).toBe(false);
    expect(isOpenAtMoment(everyDay, { date: "2026-12-26", weekday: 6, minutes: 600 }, xmas)).toBe(true);
    expect(isOpenAtMoment(everyDay, { date: "2026-12-31", weekday: 4, minutes: 16 * 60 }, xmas)).toBe(true);
  });

  it("la hora de cierre y la próxima apertura los respetan", () => {
    expect(closingTime(everyDay, thu24(14), xmas)).toBe("15:00");
    expect(nextOpening(everyDay, thu24(16), xmas)).toEqual({ inDays: 2, weekday: 6, opensAt: "08:00" });
  });

  it("encuentra la apertura después de vacaciones de más de una semana", () => {
    const vacation = Array.from({ length: 10 }, (_, i): SpecialDay => ({ date: `2026-12-${String(20 + i).padStart(2, "0")}`, ranges: [], note: null }));
    expect(nextOpening(everyDay, { date: "2026-12-20", weekday: 0, minutes: 600 }, vacation)).toMatchObject({ inDays: 10, opensAt: "08:00" });
  });

  it("un turno especial que cruza la medianoche sigue abierto al día siguiente, y uno normal no revive si ayer cerró", () => {
    const late: OpeningShift[] = [{ weekday: 4, opensAt: "18:00", closesAt: "01:00" }];
    const nye: SpecialDay[] = [{ date: "2026-12-31", ranges: [{ opensAt: "20:00", closesAt: "02:00" }], note: null }];
    const newYear = { date: "2027-01-01", weekday: 5, minutes: 90 } as const;
    expect(isOpenAtMoment([], newYear, nye)).toBe(true);
    expect(isOpenAtMoment(late, { ...newYear, minutes: 30 }, [{ date: "2026-12-31", ranges: [], note: null }])).toBe(false);
  });

  it("sin horario semanal, solo hay horario en la fecha capturada", () => {
    expect(hasScheduleToday([], xmas, thu24(9))).toBe(true);
    expect(hasScheduleToday([], xmas, { date: "2026-12-26", weekday: 6, minutes: 0 })).toBe(false);
  });
});

describe("cómo se leen y se sugieren", () => {
  it("etiqueta la fecha y las horas", () => {
    expect(specialDayLabel("2026-12-24", "2026-12-24")).toBe("Hoy, 24 dic");
    expect(specialDayLabel("2026-12-25", "2026-12-24")).toBe("Mañana, 25 dic");
    expect(specialDayLabel("2027-01-01", "2026-12-24")).toBe("Viernes 1 ene");
    expect(describeSpecialDay(xmas[0])).toBe("8:00 a.m. – 3:00 p.m.");
    expect(describeSpecialDay(xmas[1])).toBe("Cerrado");
  });

  it("deja fuera lo que ya pasó o está muy lejos", () => {
    expect(upcomingSpecialDays(xmas, "2026-12-25").map((d) => d.date)).toEqual(["2026-12-25"]);
    expect(upcomingSpecialDays(xmas, "2026-11-01", 30)).toEqual([]);
  });

  it("sugiere hoy, mañana y los festivos cercanos", () => {
    expect(holidaySuggestions("2026-12-24")).toEqual([
      { date: "2026-12-24", note: "Nochebuena" },
      { date: "2026-12-25", note: "Navidad" },
      { date: "2026-12-31", note: "Fin de año" },
      { date: "2027-01-01", note: "Año Nuevo" },
    ]);
  });
});

describe("specialDaysInputSchema", () => {
  const day = { date: "2026-12-24", ranges: [{ opensAt: "08:00", closesAt: "15:00" }], note: "" };
  it("acepta cerrado y otro horario; rechaza fechas repetidas, vacías y turnos sin duración", () => {
    expect(specialDaysInputSchema.parse([day])[0].note).toBeNull();
    expect(specialDaysInputSchema.safeParse([{ ...day, ranges: [] }]).success).toBe(true);
    expect(specialDaysInputSchema.safeParse([day, day]).success).toBe(false);
    expect(specialDaysInputSchema.safeParse([{ ...day, date: "" }]).success).toBe(false);
    expect(specialDaysInputSchema.safeParse([{ ...day, ranges: [{ opensAt: "08:00", closesAt: "08:00" }] }]).success).toBe(false);
  });
});
