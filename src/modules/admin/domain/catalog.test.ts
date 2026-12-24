import { describe, expect, it } from "vitest";
import { filterPending, pendingCafes, type AdminCafe } from "./catalog";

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
  photos: [{ id: "p", url: "/p.jpg" }],
  happenings: [],
};

describe("pendingCafes", () => {
  it("una ficha completa no tiene pendientes", () => {
    expect(pendingCafes([complete])).toEqual([]);
  });

  it("primero las que tienen más por completar", () => {
    const list = pendingCafes([
      { ...complete, id: "2", photos: [] },
      { ...complete, id: "3", photos: [], hasLocation: false, description: "4.7 en Maps (50 reseñas)" },
    ]);
    expect(list.map((c) => [c.id, c.missing])).toEqual([
      ["3", ["ubicacion", "notas", "foto"]],
      ["2", ["foto"]],
    ]);
  });

  it("no cuenta las ocultas ni las que ya cerraron", () => {
    expect(pendingCafes([{ ...complete, hours: [], isPublished: false }, { ...complete, hours: [], status: "closed" }])).toEqual([]);
  });

  it("filtra por pendiente y por nombre o colonia sin acentos", () => {
    const list = pendingCafes([
      { ...complete, id: "2", name: "Estación Nómada", photos: [] },
      { ...complete, id: "3", name: "Bruma", hasMenu: false },
    ]);
    const ids = (key: "" | "foto", query: string) => filterPending(list, key, query).map((c) => c.id);
    expect(ids("foto", "")).toEqual(["2"]);
    expect(ids("", "estacion")).toEqual(["2"]);
    expect(ids("", "centro")).toEqual(["3", "2"]);
    expect(ids("foto", "bruma")).toEqual([]);
  });
});
