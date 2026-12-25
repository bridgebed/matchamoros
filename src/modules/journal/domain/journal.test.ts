import { describe, expect, it } from "vitest";
import { toSaveVisitArgs, visitInputSchema } from "./schemas";
import { describeVisits, favoriteTasting, parseFlavorNotes, passportStamps, summarizeVisits, visitScore, type RatedVisit } from "./summary";

const base = {
  id: "30000000-0000-4000-8000-000000000001",
  cafeId: "10000000-0000-4000-8000-000000000001",
  visitedAt: "2026-12-16T08:30",
};

describe("visitInputSchema", () => {
  it("acepta una visita mínima y limpia los vacíos", () => {
    const v = visitInputSchema.parse({ ...base, companions: "  ", spentMxn: "", notes: "" });
    expect(v.companions).toBeNull();
    expect(v.spentMxn).toBeNull();
    expect(v.tastings).toEqual([]);
  });

  it("exige producto del menú o nombre libre en cada cata", () => {
    const r = visitInputSchema.safeParse({ ...base, tastings: [{ score: 4 }] });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["tastings", 0, "freeName"]);
  });

  it("rechaza calificaciones fuera de 1 a 5", () => {
    expect(visitInputSchema.safeParse({ ...base, ratings: { ambiente: 6 } }).success).toBe(false);
    expect(visitInputSchema.safeParse({ ...base, tastings: [{ freeName: "Latte", score: 0 }] }).success).toBe(false);
  });

  it("arma los argumentos de save_visit con la hora en UTC", () => {
    const v = visitInputSchema.parse({
      ...base,
      spentMxn: "85.5",
      ratings: { ambiente: 5 },
      tastings: [{ freeName: "Latte", score: "4", acidity: "", flavorNotes: ["nuez"] }],
    });
    const args = toSaveVisitArgs(v, "America/Matamoros");
    expect(args.p_visit.visited_at).toBe("2026-12-16T14:30:00.000Z");
    expect(args.p_visit.spent_mxn).toBe(85.5);
    expect(args.p_ratings).toEqual([{ dimension_key: "ambiente", score: 5 }]);
    expect(args.p_tastings[0]).toMatchObject({ free_name: "Latte", score: 4, acidity: null, flavor_notes: ["nuez"] });
  });
});

describe("summary", () => {
  const visits: RatedVisit[] = [
    { visitedAt: "2026-12-01T15:00:00Z", ratings: { ambiente: 5, servicio: 4 }, tastings: [{ score: 5 }] },
    { visitedAt: "2026-12-10T15:00:00Z", ratings: {}, tastings: [{ score: 3 }, { score: 4 }] },
  ];

  it("promedia dimensiones de una visita", () => {
    expect(visitScore(visits[0])).toBe(4.5);
    expect(visitScore(visits[1])).toBeNull();
  });

  it("resume las visitas a una cafetería", () => {
    expect(summarizeVisits(visits)).toEqual({
      visits: 2,
      lastVisitAt: "2026-12-10T15:00:00Z",
      averageVisitScore: 4.5,
      averageTastingScore: 4,
    });
    expect(summarizeVisits([]).averageVisitScore).toBeNull();
  });

  it("separa notas de sabor", () => {
    expect(parseFlavorNotes("Chocolate, nuez; chocolate\ncaramelo, ")).toEqual(["chocolate", "nuez", "caramelo"]);
  });
});

describe("passportStamps", () => {
  it("da un sello por cafetería, la más reciente primero", () => {
    const stamps = passportStamps([
      { cafeId: "a", cafeName: "Pilea", visitedAt: "2026-12-10T10:00:00Z" },
      { cafeId: "b", cafeName: "La Taza", visitedAt: "2026-12-16T08:00:00Z" },
      { cafeId: "a", cafeName: "Pilea", visitedAt: "2026-12-12T10:00:00Z" },
    ]);
    expect(stamps).toEqual([
      { cafeId: "b", cafeName: "La Taza" },
      { cafeId: "a", cafeName: "Pilea" },
    ]);
  });
});

describe("favoriteTasting", () => {
  it("elige el mejor promedio y desempata por veces pedido", () => {
    const visit = (...tastings: [string, number][]) => ({ tastings: tastings.map(([name, score]) => ({ name, score })) });
    expect(favoriteTasting([])).toBeNull();
    expect(favoriteTasting([visit(["Latte", 5], ["V60", 4]), visit(["Latte", 2])])).toBe("V60");
    expect(favoriteTasting([visit(["Moka", 5]), visit(["Latte", 5]), visit(["Latte", 5])])).toBe("Latte");
  });
});

describe("describeVisits", () => {
  it("cuenta las visitas y dice cuándo fue la última", () => {
    const visits = [{ visitedAt: "2026-12-20T18:00:00Z" }, { visitedAt: "2026-12-24T18:00:00Z" }];
    expect(describeVisits(visits, "2026-12-25")).toBe("2 visitas · la última ayer");
    expect(describeVisits([], "2026-12-25")).toBeNull();
  });
});
