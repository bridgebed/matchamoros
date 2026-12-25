import { describe, expect, it } from "vitest";
import {
  badgeInputSchema,
  badgeProgress,
  badgeRuleSchema,
  badgeStatus,
  DEFAULT_LOOK,
  describeRule,
  newAwards,
  passportBadges,
  type Badge,
  type BadgeRule,
} from "./badges";
import { dateVisit, topCafe, weekStreak, type BadgeVisit } from "./visits";

const visit = (id: string, cafeId: string, visitedAt: string, more: Partial<BadgeVisit> = {}) =>
  dateVisit({ id, cafeId, cafeName: cafeId, visitedAt, companions: null, notes: null, hasPhoto: false, tastings: [], ...more }, "America/Matamoros");
const badge = (id: string, rule: BadgeRule, more: Partial<Badge> = {}): Badge => ({
  id,
  name: id,
  hint: null,
  rule,
  look: DEFAULT_LOOK,
  imagePath: null,
  imageUrl: null,
  startsOn: null,
  endsOn: null,
  isActive: true,
  ...more,
});
const progress = (rule: BadgeRule, visits: ReturnType<typeof visit>[], more: Partial<Badge> = {}) => badgeProgress(badge("x", rule, more), visits);
const TODAY = "2026-12-25";
const NOON = "2026-12-10T18:00:00Z"; // Jueves.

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

describe("reglas", () => {
  it("usa la hora de Matamoros", () => {
    // 14:30 UTC son las 8:30 a.m.; 01:30 UTC, las 7:30 p.m. del día anterior.
    const visits = [visit("1", "a", "2026-12-10T14:30:00Z"), visit("2", "a", "2026-12-10T01:30:00Z")];
    expect(progress({ count: "visits", goal: 3, hours: { from: 0, to: 9 } }, visits)).toBe(1);
    expect(progress({ count: "visits", goal: 3, hours: { from: 19, to: 24 } }, visits)).toBe(1);
    expect(progress({ count: "visits", goal: 3, hours: { from: 19, to: 9 } }, visits)).toBe(2);
    expect(progress({ count: "visits", goal: 3, weekdays: [3] }, visits)).toBe(1);
  });
  it("ir solo no cuenta como compañía", () => {
    const rule: BadgeRule = { count: "visits", goal: 5, company: true };
    expect(progress(rule, [visit("1", "a", NOON, { companions: "Solo" }), visit("2", "a", NOON, { companions: "Ana" })])).toBe(1);
  });
  it("busca lo que probaste sin acentos y solo cuenta eso", () => {
    const visits = [visit("1", "a", NOON, { tastings: [{ name: "Té Matcha" }, { name: "Concha" }] }), visit("2", "b", NOON, { tastings: [{ name: "te matcha" }] })];
    expect(progress({ count: "tastings", goal: 9 }, visits)).toBe(2);
    expect(progress({ count: "tastings", goal: 9, tasting: "MATCHÁ" }, visits)).toBe(1);
    expect(progress({ count: "cafes", goal: 9, tasting: "matcha" }, visits)).toBe(2);
  });
  it("junta varios filtros y no pasa de la meta", () => {
    const visits = [visit("1", "a", NOON, { notes: "Rico", hasPhoto: true }), visit("2", "a", NOON, { notes: "Rico" }), visit("3", "b", NOON, { hasPhoto: true })];
    expect(progress({ count: "visits", goal: 5, notes: true, photo: true }, visits)).toBe(1);
    expect(progress({ count: "same_cafe", goal: 5 }, visits)).toBe(2);
    expect(progress({ count: "visits", goal: 2 }, visits)).toBe(2);
    expect(progress({ count: "visits", goal: 5, cafeIds: ["b"] }, visits)).toBe(1);
  });
  it("una temporal solo cuenta sus días, incluidos el primero y el último", () => {
    const visits = ["2026-12-09T18:00:00Z", NOON, "2026-12-13T04:00:00Z", "2026-12-13T18:00:00Z"].map((at, i) => visit(String(i), "a", at));
    expect(progress({ count: "visits", goal: 9 }, visits, { startsOn: "2026-12-10", endsOn: "2026-12-12" })).toBe(2);
  });
  it("no acepta un filtro desconocido como si no existiera", () => {
    expect(badgeRuleSchema.safeParse({ count: "visits", goal: 1 }).success).toBe(true);
    expect(badgeRuleSchema.safeParse({ count: "visits", goal: 1, luna: "llena" }).success).toBe(false);
  });
  it("se describe sola", () => {
    expect(describeRule({ count: "visits", goal: 3, hours: { from: 0, to: 9 } })).toBe("3 visitas antes de las 9 a.m.");
    expect(describeRule({ count: "cafes", goal: 2, weekdays: [0, 6], tasting: "matcha" })).toBe("2 cafeterías distintas en sáb, dom probando «matcha»");
  });
});

describe("fechas", () => {
  const dates = { isActive: true, startsOn: "2026-12-20", endsOn: "2026-12-25" };
  it("dice en qué va una temporal", () => {
    expect(["2026-12-19", "2026-12-20", "2026-12-25", "2026-12-26"].map((d) => badgeStatus(dates, d))).toEqual(["scheduled", "active", "active", "ended"]);
    expect(badgeStatus({ ...dates, isActive: false }, TODAY)).toBe("retired");
  });
  it("pide las dos fechas y en orden", () => {
    const base = badge("x", { count: "visits", goal: 1 });
    const ok = (startsOn: string | null, endsOn: string | null) => badgeInputSchema.safeParse({ ...base, id: undefined, startsOn, endsOn }).success;
    expect([ok(null, null), ok("2026-12-20", "2026-12-20"), ok("2026-12-20", null), ok("2026-12-20", "2026-12-19")]).toEqual([true, true, false, false]);
  });
});

describe("newAwards", () => {
  const five = badge("cinco", { count: "cafes", goal: 5 });
  const visits = ["a", "b", "c", "d", "e", "f"].map((c, i) => visit(c, c, `2026-12-1${i}T18:00:00Z`));

  it("guarda la visita con la que se completó, sin importar el orden", () => {
    expect(newAwards([five], [], [...visits].reverse(), TODAY)).toEqual([{ badgeId: "cinco", visitId: "e", earnedOn: "2026-12-14" }]);
  });
  it("la recién guardada es la que gana, aunque sea de otro día", () => {
    const [, ...rest] = visits;
    const late = visit("g", "e", "2026-12-24T18:00:00Z");
    expect(newAwards([five], [], [...visits.slice(1, 5), visits[0], late], TODAY, "a")[0].visitId).toBe("a");
    // Si ya se cumplía sin ella, no se la lleva.
    expect(newAwards([five], [], [...rest, late], TODAY, "g")[0].visitId).toBe("f");
  });
  it("no repite, no da retiradas ni programadas, y sí las que terminaron", () => {
    const award = { badgeId: "cinco", visitId: null, earnedOn: "2026-01-01" };
    expect(newAwards([five], [award], visits, TODAY)).toEqual([]);
    expect(newAwards([{ ...five, isActive: false }], [], visits, TODAY)).toEqual([]);
    expect(newAwards([{ ...five, startsOn: "2026-12-10", endsOn: "2026-12-30" }], [], visits, "2026-12-09")).toEqual([]);
    expect(newAwards([{ ...five, startsOn: "2026-12-10", endsOn: "2026-12-14" }], [], visits, TODAY)).toHaveLength(1);
  });
});

describe("passportBadges", () => {
  const visits = [visit("1", "a", NOON)];
  const always = badge("siempre", { count: "visits", goal: 2 });
  it("la ganada se queda aunque se retire o la visita ya no esté", () => {
    const retired = { ...always, isActive: false };
    expect(passportBadges([retired], [], visits, TODAY)).toEqual([]);
    expect(passportBadges([retired], [{ badgeId: "siempre", visitId: null, earnedOn: "2026-12-01" }], [], TODAY)).toMatchObject([{ earnedOn: "2026-12-01", count: 2 }]);
  });
  it("primero la temporal, luego las ganadas", () => {
    const temporary = badge("temporal", { count: "visits", goal: 9 }, { startsOn: "2026-12-20", endsOn: "2026-12-30" });
    const earned = badge("ganada", { count: "visits", goal: 1 });
    const list = passportBadges([always, earned, temporary], [{ badgeId: "ganada", visitId: "1", earnedOn: "2026-12-10" }], visits, TODAY);
    expect(list.map((b) => b.id)).toEqual(["temporal", "ganada", "siempre"]);
  });
  it("una sorpresa no delata nada hasta ganarla", () => {
    const secret = badge("Matcha lover", { count: "visits", goal: 2 }, { id: "s", hint: "5 matchas", imageUrl: "x.webp", look: { ...DEFAULT_LOOK, emoji: "🍵", locked: "secret" } });
    const [hidden] = passportBadges([secret], [], visits, TODAY);
    expect(JSON.stringify(hidden)).not.toMatch(/atcha|🍵|x\.webp/);
    expect(passportBadges([secret], [{ badgeId: "s", visitId: null, earnedOn: TODAY }], visits, TODAY)[0].name).toBe("Matcha lover");
  });
});

it("la cafetería a la que más vas", () => {
  expect(topCafe([])).toBeNull();
  expect(topCafe([visit("1", "a", NOON), visit("2", "b", NOON), visit("3", "b", NOON)])).toMatchObject({ cafeId: "b", visits: 2 });
});
