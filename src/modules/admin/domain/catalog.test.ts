import { describe, expect, it } from "vitest";
import { filterCafes, toListItem, type AdminCafe, type CafeView } from "./catalog";

const complete: AdminCafe = {
  id: "1",
  slug: "a",
  name: "A",
  description: "Espresso bar tranquilo",
  address: "Calle 1",
  neighborhood: "Centro",
  city: "Matamoros",
  instagram: null,
  priceLevel: 2,
  status: "active",
  isPublished: true,
  hours: [{ weekday: 1, opensAt: "08:00", closesAt: "20:00" }],
  specialDays: [],
  highlights: [],
  menu: [],
  hasMenu: true,
  hasLocation: true,
  gaps: [],
  photos: [{ id: "p", url: "/p.jpg" }],
  happenings: [],
};

const list = [
  complete,
  { ...complete, id: "2", name: "Estación Nómada", gaps: ["foto"] },
  { ...complete, id: "3", name: "Bruma", neighborhood: null, isPublished: false, gaps: ["horario", "foto"] },
  { ...complete, id: "4", name: "Cerrada", status: "closed", gaps: ["menu"] },
].map((c) => toListItem(c as AdminCafe));

const ids = (view: CafeView, gap: "" | "horario" | "foto" | "menu" = "", query = "") => filterCafes(list, { view, gap, query }).map((c) => c.id);

describe("filterCafes", () => {
  it("todas, por nombre", () => expect(ids("todas")).toEqual(["1", "3", "4", "2"]));
  it("pendientes: primero las que tienen más, sin las que ya cerraron", () => expect(ids("pendientes")).toEqual(["3", "2"]));
  it("ocultas", () => expect(ids("ocultas")).toEqual(["3"]));
  it("filtra por lo que falta y por nombre o colonia sin acentos", () => {
    expect(ids("pendientes", "horario")).toEqual(["3"]);
    expect(ids("todas", "", "estacion")).toEqual(["2"]);
    expect(ids("todas", "", "matamoros")).toEqual(["3"]);
    expect(ids("pendientes", "foto", "centro")).toEqual(["2"]);
  });
});
