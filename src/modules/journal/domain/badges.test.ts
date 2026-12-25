import { describe, expect, it } from "vitest";
import { journalBadges, monthGrid, shiftMonth, topCafe, visitRewards, weekStreak, type BadgeVisit } from "./badges";

const TZ = "America/Matamoros";
const visit = (id: string, cafeId: string, visitedAt: string, more: Partial<BadgeVisit> = {}): BadgeVisit => ({
  id,
  cafeId,
  cafeName: cafeId,
  visitedAt,
  companions: null,
  notes: null,
  spentMxn: null,
  tastings: [],
  ...more,
});

describe("weekStreak", () => {
  it("cuenta semanas de lunes a domingo, sin importar cuántas visitas", () => {
    // Domingo 13, lunes 14 y jueves 24 de diciembre de 2026: tres semanas seguidas.
    expect(weekStreak(["2026-12-13", "2026-12-14", "2026-12-15", "2026-12-24"], "2026-12-25")).toEqual({ current: 3, best: 3 });
  });
  it("sigue viva la semana siguiente y luego se pierde", () => {
    expect(weekStreak(["2026-12-13"], "2026-12-20").current).toBe(1);
    expect(weekStreak(["2026-12-13"], "2026-12-21")).toEqual({ current: 0, best: 1 });
    expect(weekStreak([], "2026-12-21")).toEqual({ current: 0, best: 0 });
  });
});

describe("insignias", () => {
  const earned = (visits: BadgeVisit[]) => journalBadges(visits, TZ).filter((b) => b.earned).map((b) => b.key);

  it("usa la hora de Matamoros", () => {
    // 14:30 UTC son las 8:30 a.m.; 01:30 UTC, las 7:30 p.m. del día anterior.
    const at = (iso: string) => ["1", "2", "3"].map((id) => visit(id, "a", iso));
    expect(earned(at("2026-12-10T14:30:00Z"))).toContain("con-el-sol");
    expect(earned(at("2026-12-10T01:30:00Z"))).toContain("cafe-de-noche");
  });
  it("ir solo no cuenta como compañía", () => {
    const five = (companions: string) => Array.from({ length: 5 }, (_, i) => visit(String(i), "a", "2026-12-10T18:00:00Z", { companions }));
    expect(earned(five("Solo"))).not.toContain("en-compania");
    expect(earned(five("Ana"))).toContain("en-compania");
  });
  it("dice qué se ganó con una visita", () => {
    const visits = ["a", "b", "c", "d", "e"].map((c) => visit(c, c, "2026-12-10T18:00:00Z"));
    expect(visitRewards(visits, "e", TZ)).toMatchObject({ newStamp: true, badges: [{ key: "trotacafes" }] });
    expect(visitRewards([...visits, visit("f", "a", "2026-12-11T18:00:00Z")], "f", TZ)).toEqual({ newStamp: false, badges: [] });
    expect(visitRewards(visits, "otra", TZ)).toEqual({ newStamp: false, badges: [] });
  });
  it("la cafetería a la que más vas", () => {
    expect(topCafe([])).toBeNull();
    expect(topCafe([visit("1", "a", ""), visit("2", "b", ""), visit("3", "b", "")])).toMatchObject({ cafeId: "b", visits: 2 });
  });
});

describe("calendario", () => {
  it("empieza en lunes", () => {
    const grid = monthGrid("2026-12"); // El 1 de diciembre de 2026 es martes.
    expect(grid.slice(0, 2)).toEqual([null, "2026-12-01"]);
    expect(grid).toHaveLength(32);
  });
  it("cambia de año", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
  });
});
