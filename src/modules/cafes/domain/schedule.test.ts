import { describe, expect, it } from "vitest";
import type { OpeningShift } from "./hours";
import {
  applyPreset,
  closedDays,
  crossesMidnight,
  describeDays,
  describeSchedule,
  toBlocks,
  toShifts,
  toggleDay,
} from "./schedule";

const weekdays8to20: OpeningShift[] = [1, 2, 3, 4, 5].map((d) => ({
  weekday: d as OpeningShift["weekday"],
  opensAt: "08:00",
  closesAt: "20:00",
}));

describe("toBlocks / toShifts", () => {
  it("junta los días con los mismos turnos", () => {
    const shifts: OpeningShift[] = [
      ...weekdays8to20,
      { weekday: 6, opensAt: "09:00", closesAt: "01:00" },
      { weekday: 0, opensAt: "09:00", closesAt: "01:00" },
    ];
    const blocks = toBlocks(shifts);
    expect(blocks).toEqual([
      { days: [1, 2, 3, 4, 5], ranges: [{ opensAt: "08:00", closesAt: "20:00" }] },
      { days: [6, 0], ranges: [{ opensAt: "09:00", closesAt: "01:00" }] },
    ]);
    expect(toShifts(blocks)).toHaveLength(7);
  });

  it("respeta días con dos turnos", () => {
    const shifts: OpeningShift[] = [
      { weekday: 1, opensAt: "16:00", closesAt: "20:00" },
      { weekday: 1, opensAt: "08:00", closesAt: "12:00" },
      { weekday: 2, opensAt: "08:00", closesAt: "12:00" },
    ];
    const blocks = toBlocks(shifts);
    expect(blocks).toHaveLength(2);
    expect(blocks[0].ranges).toHaveLength(2);
    expect(toShifts(blocks)).toEqual([
      { weekday: 1, opensAt: "08:00", closesAt: "12:00" },
      { weekday: 1, opensAt: "16:00", closesAt: "20:00" },
      { weekday: 2, opensAt: "08:00", closesAt: "12:00" },
    ]);
  });

  it("si un día quedó en dos bloques, gana el primero", () => {
    const shifts = toShifts([
      { days: [1], ranges: [{ opensAt: "08:00", closesAt: "12:00" }] },
      { days: [1, 2], ranges: [{ opensAt: "09:00", closesAt: "13:00" }] },
    ]);
    expect(shifts).toEqual([
      { weekday: 1, opensAt: "08:00", closesAt: "12:00" },
      { weekday: 2, opensAt: "09:00", closesAt: "13:00" },
    ]);
  });
});

describe("toggleDay", () => {
  it("mueve el día de un bloque a otro", () => {
    const blocks = applyPreset("weekdays-weekend", []);
    const next = toggleDay(blocks, 1, 5);
    expect(next[0].days).toEqual([1, 2, 3, 4]);
    expect(next[1].days).toEqual([5, 6, 0]);
  });

  it("apagar un día lo deja cerrado", () => {
    const next = toggleDay(applyPreset("all-week", []), 0, 0);
    expect(closedDays(next)).toEqual([0]);
  });
});

describe("textos", () => {
  it("describe rangos de días", () => {
    expect(describeDays([1, 2, 3, 4, 5])).toBe("Lun a Vie");
    expect(describeDays([6, 0])).toBe("Sáb y Dom");
    expect(describeDays([1, 3, 5])).toBe("Lun, Mié y Vie");
    expect(describeDays([0, 1, 2, 3, 4, 5, 6])).toBe("Todos los días");
  });

  it("lee el horario completo con los días cerrados", () => {
    expect(describeSchedule(weekdays8to20)).toEqual(["Lun a Vie · 8:00 a.m. – 8:00 p.m.", "Sáb y Dom · Cerrado"]);
    expect(describeSchedule([])).toEqual([]);
  });

  it("detecta turnos que cruzan la medianoche", () => {
    expect(crossesMidnight({ opensAt: "18:00", closesAt: "01:00" })).toBe(true);
    expect(crossesMidnight({ opensAt: "08:00", closesAt: "20:00" })).toBe(false);
  });
});
