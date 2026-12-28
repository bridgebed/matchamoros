import { describe, expect, it } from "vitest";
import { buildOverview, type CafeDailyStat, type ComparableCafe } from "./overview";

const today = "2026-12-28";
const cafe = (id: string, over: Partial<ComparableCafe> = {}): ComparableCafe => ({
  id, name: id, place: "Centro", isPublished: true, status: "active", gaps: [], ...over,
});
const stat = (cafeId: string, date: string, total: number, event: CafeDailyStat["event"] = "view"): CafeDailyStat => ({ cafeId, date, total, event });
const ids = (rows: { cafe: ComparableCafe }[]) => rows.map((r) => r.cafe.id);

describe("buildOverview", () => {
  it("suma solo los últimos 30 días y ordena por visitas", () => {
    const o = buildOverview([cafe("a"), cafe("b"), cafe("c")], [stat("a", "2026-11-28", 50), stat("a", "2026-11-29", 2), stat("b", today, 9), stat("b", today, 3, "contact")], today);
    expect(o.totals).toEqual({ view: 11, directions: 0, contact: 3 });
    expect(ids(o.all)).toEqual(["b", "a", "c"]);
  });

  it("deja fuera las ocultas, y a las cerradas no les pide nada", () => {
    const cafes = [cafe("oculta", { isPublished: false, gaps: ["foto"] }), cafe("cerrada", { status: "closed", gaps: ["foto"] }), cafe("a", { gaps: ["foto"] }), cafe("sin visitas", { gaps: ["foto"] })];
    const o = buildOverview(cafes, ["oculta", "cerrada", "a"].map((id) => stat(id, today, 5)), today);
    expect(ids(o.incomplete)).toEqual(["a"]);
    expect(o.totals.view).toBe(10);
  });

  it("compara semanas solo cuando ya hay dos completas", () => {
    const rows = [stat("a", "2026-12-22", 8), stat("a", "2026-12-21", 3)];
    const early = buildOverview([cafe("a")], rows, today);
    expect(early.rising).toEqual([]);
    expect(early.comparableFrom).toBe("2027-01-03");
    const ready = buildOverview([cafe("a")], [...rows, stat("a", "2026-12-15", 1)], today);
    expect(ready.comparableFrom).toBeNull();
    expect(ready.rising[0]).toMatchObject({ week: 8, previousWeek: 4 });
  });

  it("no dice que sube la que tiene muy pocas visitas", () => {
    const o = buildOverview([cafe("a")], [stat("a", today, 4), stat("a", "2026-12-10", 1)], today);
    expect(o.rising).toEqual([]);
  });

  it("señala las muy vistas con menos de la mitad de los toques normales", () => {
    const o = buildOverview(
      [cafe("normal"), cafe("baja"), cafe("pocas")],
      [stat("normal", today, 40), stat("normal", today, 12, "directions"), stat("baja", today, 24), stat("baja", today, 1, "directions"), stat("pocas", today, 19)],
      today,
    );
    expect(ids(o.fewDirections)).toEqual(["baja"]);
  });

  it("si nadie ha tocado «Cómo llegar», no señala a ninguna", () => {
    expect(buildOverview([cafe("a")], [stat("a", today, 90)], today).fewDirections).toEqual([]);
  });
});
