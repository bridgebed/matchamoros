import { describe, expect, it } from "vitest";
import { PROMO } from "@/modules/happenings/domain/test-kinds";
import { buildListCaption, defaultListTitle, listCandidates, NO_FILTERS, specialDates, type ListCafe, type ListOptions } from "./lists";

const cafe = (id: string, opensAt: string, closesAt: string, extra: Partial<ListCafe> = {}): ListCafe => ({
  id,
  name: id,
  neighborhood: null,
  city: "Matamoros",
  priceLevel: null,
  hours: [{ weekday: 0, opensAt, closesAt }],
  specialDays: [],
  highlights: [],
  happenings: [],
  menu: [],
  ...extra,
});
const promo = { id: "p1", kind: PROMO, title: "2x1", startsOn: "2026-12-01", endsOn: null, weekdays: [], startsAt: null, endsAt: null, priceMxn: 45 };
const cafes = [
  cafe("Noche", "18:00", "01:00", { neighborhood: "Centro", priceLevel: 3, specialDays: [{ date: "2026-12-25", ranges: [], note: null }] }),
  cafe("Alba", "07:30", "14:00", { highlights: ["Wifi"], neighborhood: "Centro", priceLevel: 1 }),
  cafe("Tarde", "08:00", "23:00", {
    highlights: ["Wifi"],
    menu: [
      { id: "m1", name: "Matcha latte", priceMxn: 70, seasonal: false },
      { id: "m2", name: "Mátcha frío", priceMxn: 55, seasonal: false },
      { id: "m3", name: "Matcha ceremonial", priceMxn: null, seasonal: false },
    ],
    happenings: [promo],
    specialDays: [{ date: "2026-12-25", ranges: [{ opensAt: "10:00", closesAt: "15:30" }], note: null }],
  }),
];
const options = (o: Partial<ListOptions>): ListOptions => ({ kind: "cafeterias", day: 0, date: "", product: "", ...NO_FILTERS, ...o });
const pick = (o: Partial<ListOptions>) => listCandidates(cafes, options(o)).map((e) => [e.id, e.value]);

describe("listCandidates", () => {
  it("ordena por la hora en que abren", () => {
    expect(pick({ kind: "temprano" })).toEqual([["Alba", "7:30 a.m."], ["Tarde", "8 a.m."], ["Noche", "6 p.m."]]);
  });

  it("cerrar pasada la medianoche es más tarde que a las 11", () => {
    expect(pick({ kind: "tarde" })).toEqual([["Noche", "1 a.m."], ["Tarde", "11 p.m."], ["Alba", "2 p.m."]]);
  });

  it("deja fuera las que ese día cierran", () => {
    expect(pick({ kind: "temprano", day: 1 })).toEqual([]);
  });

  it("en una fecha solo salen las que capturaron su horario, primero las que abren", () => {
    expect(specialDates(cafes)).toEqual(["2026-12-25"]);
    expect(pick({ kind: "fecha", date: "2026-12-25" })).toEqual([["Tarde", "10 a.m. – 3:30 p.m."], ["Noche", "Cerrado"]]);
  });

  it("busca un producto en los menús y da su mejor precio", () => {
    expect(pick({ kind: "producto", product: "matcha" })).toEqual([["Tarde", "$55"]]);
    expect(pick({ kind: "producto" })).toEqual([]);
  });

  it("los filtros se suman en cualquier lista", () => {
    expect(pick({ highlight: "Wifi" }).map(([id]) => id)).toEqual(["Alba", "Tarde"]);
    expect(pick({ highlight: "Wifi", place: "Centro" }).map(([id]) => id)).toEqual(["Alba"]);
    // Sin precio capturado no se puede prometer que sea barata.
    expect(pick({ maxPrice: 2 }).map(([id]) => id)).toEqual(["Alba"]);
    expect(pick({ kind: "promos", highlight: "Wifi" })).toEqual([["p1", "$45"]]);
    expect(pick({ kind: "promos", place: "Centro" })).toEqual([]);
  });
});

it("el texto numera la lista y dice si abre o cierra", () => {
  const o = options({ kind: "temprano" });
  const caption = buildListCaption(defaultListTitle(o), listCandidates(cafes, o), o, "https://ejemplo.mx/directorio");
  expect(caption).toContain("Domingo tempranero ☕\n\n1. Alba, Centro (abre 7:30 a.m.)\n2.");
  expect(caption).toContain("ejemplo.mx/directorio (link en la bio)");
});
