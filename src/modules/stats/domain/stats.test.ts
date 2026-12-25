import { describe, expect, it } from "vitest";
import { describeStats, statsSince, summarizeStats } from "./stats";

describe("summarizeStats", () => {
  const today = "2026-12-24";

  it("separa los últimos 30 días de los 30 anteriores", () => {
    const { totals } = summarizeStats(
      [
        { date: "2026-12-24", event: "view", total: 5 },
        { date: "2026-11-25", event: "view", total: 2 },
        { date: "2026-11-24", event: "view", total: 4 },
        { date: "2026-10-28", event: "view", total: 1 },
        { date: "2026-12-01", event: "directions", total: 3 },
      ],
      today,
    );
    expect(totals.view).toEqual({ current: 7, previous: 5 });
    expect(totals.directions).toEqual({ current: 3, previous: 0 });
    expect(totals.contact).toEqual({ current: 0, previous: 0 });
  });

  it("no compara mientras el periodo anterior esté incompleto", () => {
    const { totals } = summarizeStats([{ date: "2026-11-20", event: "view", total: 4 }], today);
    expect(totals.view).toEqual({ current: 0, previous: null });
  });

  it("llena con ceros los días sin visitas y termina hoy", () => {
    const { days } = summarizeStats([{ date: "2026-12-23", event: "view", total: 9 }], today);
    expect(days).toHaveLength(30);
    expect(days[0]).toEqual({ date: "2026-11-25", views: 0 });
    expect(days.slice(-2)).toEqual([{ date: "2026-12-23", views: 9 }, { date: today, views: 0 }]);
    expect(statsSince(today)).toBe("2026-10-26");
  });
});

describe("describeStats", () => {
  it("cuenta las visitas y los toques del periodo", () => {
    const summary = summarizeStats([{ date: "2026-12-24", event: "view", total: 1 }, { date: "2026-12-24", event: "directions", total: 3 }], "2026-12-24");
    expect(describeStats(summary)).toBe("1 visita a la ficha en 30 días · 3 en «Cómo llegar»");
  });
});
