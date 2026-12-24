import { describe, expect, it } from "vitest";
import { pendingWork, type AdminCafe } from "./catalog";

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
  highlights: [],
  hasMenu: true,
  hasLocation: true,
  photos: [{ id: "p", url: "/p.jpg" }],
  happenings: [],
};

describe("pendingWork", () => {
  it("una ficha completa no tiene pendientes", () => {
    expect(pendingWork([complete])).toEqual([]);
  });

  it("junta por tipo, con lo urgente primero", () => {
    const groups = pendingWork([
      { ...complete, id: "2", photos: [], description: "4.7 en Maps (50 reseñas)" },
      { ...complete, id: "3", photos: [], hasLocation: false },
    ]);
    expect(groups.map((g) => [g.key, g.cafes.map((c) => c.id)])).toEqual([
      ["ubicacion", ["3"]],
      ["notas", ["2"]],
      ["foto", ["2", "3"]],
    ]);
  });

  it("no cuenta las ocultas ni las que ya cerraron", () => {
    expect(pendingWork([{ ...complete, hours: [], isPublished: false }, { ...complete, hours: [], status: "closed" }])).toEqual([]);
  });
});
