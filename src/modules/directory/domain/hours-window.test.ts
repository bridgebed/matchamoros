import { describe, expect, it } from "vitest";
import type { LocalMoment } from "@/modules/cafes/domain";
import {
  chooseDayPart,
  DAY_PARTS,
  describeHoursOn,
  describeWindow,
  endTimes,
  hoursFilter,
  lacksHours,
  moveStart,
  parseWindow,
  serializeWindow,
  suggestedWindow,
  upcomingWeekdays,
  type HoursWindow,
} from "./hours-window";
import type { DirectoryCafe } from "./types";

const wednesday: LocalMoment = { date: "2026-12-30", weekday: 3, minutes: 18 * 60 + 34 };
const fridayNight: HoursWindow = { weekday: 5, from: "19:00", to: "21:00", match: "all" };
const cafe = (over: Partial<DirectoryCafe>) =>
  ({ status: "active", hours: [{ weekday: 5, opensAt: "08:00", closesAt: "22:00" }], specialDays: [], ...over }) as DirectoryCafe;
const passes = (c: DirectoryCafe, window = fridayNight) => hoursFilter(window).test(c, { now: wednesday });

describe("filtro por horas", () => {
  it("evalúa el próximo día elegido, no hoy, con sus días especiales", () => {
    expect(passes(cafe({}))).toBe(true);
    expect(passes(cafe({}), { ...fridayNight, weekday: 3 })).toBe(false);
    // El próximo viernes es 1 de enero.
    expect(passes(cafe({ specialDays: [{ date: "2027-01-01", ranges: [], note: "Año Nuevo" }] }))).toBe(false);
    expect(passes(cafe({ specialDays: [{ date: "2027-01-08", ranges: [], note: null }] }))).toBe(true);
  });

  it("con el rango sugerido de 7 a 11 incluye la que cierra a las 10", () => {
    const window: HoursWindow = { ...suggestedWindow(wednesday), weekday: 5, from: "19:00", to: "23:00" };
    expect(passes(cafe({}), window)).toBe(true);
    expect(passes(cafe({}), { ...window, match: "all" })).toBe(false);
  });

  it("deja fuera las cerradas temporalmente y distingue las que no tienen horario", () => {
    expect(passes(cafe({ status: "temporarily_closed" }))).toBe(false);
    expect(passes(cafe({ hours: [] }))).toBe(false);
    expect(lacksHours(cafe({ hours: [] }), fridayNight, wednesday)).toBe(true);
    expect(lacksHours(cafe({}), { ...fridayNight, weekday: 3 }, wednesday)).toBe(false);
  });

  it("se lee corto", () => {
    expect(describeWindow(fridayNight, wednesday)).toBe("Vie 7 a 9 p.m.");
    expect(describeWindow({ ...fridayNight, weekday: 3, from: "11:30", to: "13:00" }, wednesday)).toBe("Hoy 11:30 a.m. a 1 p.m.");
    expect(describeWindow({ ...fridayNight, weekday: 4, from: "21:00", to: "00:00" }, wednesday)).toBe("Mañana 9 p.m. a 12 a.m.");
    expect(describeHoursOn(cafe({}), fridayNight, wednesday)).toBe("Vie: 8:00 a.m. – 10:00 p.m.");
    expect(describeHoursOn(cafe({ hours: [] }), fridayNight, wednesday)).toBeNull();
  });

  it("elige mañana, tarde o noche, y pasa al día siguiente si la de hoy ya terminó", () => {
    const [morning, afternoon, night] = DAY_PARTS;
    const today: HoursWindow = { ...fridayNight, weekday: 3 };
    // Son las 6:34 p.m. del miércoles.
    expect(chooseDayPart(today, morning, wednesday)).toEqual({ weekday: 4, from: "07:00", to: "12:00", match: "some" });
    expect(chooseDayPart(today, afternoon, wednesday).weekday).toBe(3);
    expect(chooseDayPart(today, night, wednesday).weekday).toBe(3);
    expect(chooseDayPart(fridayNight, morning, wednesday).weekday).toBe(5);
    expect(describeWindow(chooseDayPart(fridayNight, afternoon, wednesday), wednesday)).toBe("Vie en la tarde");
  });

  it("sugiere las próximas dos horas y, ya de noche, mañana temprano", () => {
    expect(suggestedWindow(wednesday)).toEqual({ weekday: 3, from: "19:00", to: "21:00", match: "some" });
    expect(suggestedWindow({ date: "2027-01-02", weekday: 6, minutes: 22 * 60 })).toMatchObject({ weekday: 0, from: "08:00" });
    expect(suggestedWindow({ ...wednesday, minutes: 60 })).toMatchObject({ weekday: 3, from: "07:00" });
  });

  it("mover el inicio conserva la duración, aun pasando la medianoche", () => {
    expect(moveStart(fridayNight, "20:30")).toMatchObject({ from: "20:30", to: "22:30" });
    expect(moveStart(fridayNight, "23:00")).toMatchObject({ from: "23:00", to: "01:00" });
    expect(moveStart({ ...fridayNight, from: "23:00", to: "01:00" }, "10:00")).toMatchObject({ to: "12:00" });
    expect(endTimes("23:00")).not.toContain("23:00");
    expect(endTimes("23:00").slice(0, 2)).toEqual(["23:30", "00:00"]);
  });

  it("ofrece siete días desde hoy", () => {
    expect(upcomingWeekdays(wednesday)).toEqual([3, 4, 5, 6, 0, 1, 2]);
  });

  it("va y vuelve de la dirección, e ignora lo inválido", () => {
    const some: HoursWindow = { ...fridayNight, match: "some" };
    expect(serializeWindow(some)).toBe("5-1900-2100-rato");
    expect(parseWindow(serializeWindow(some))).toEqual(some);
    expect(parseWindow(serializeWindow(fridayNight))).toEqual(fridayNight);
    for (const bad of [undefined, "", "7-1900-2100", "5-2500-2100", "5-1900-1900", "5-1910-2100"]) expect(parseWindow(bad)).toBeNull();
  });
});
