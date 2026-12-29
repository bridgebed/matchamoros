import { describe, expect, it } from "vitest";
import { editHref, groupByCafe, topicOf, type Suggestion } from "./suggestion";

const suggestion = (id: string, cafeId: string): Suggestion => ({
  id,
  cafeId,
  cafeName: `Café ${cafeId}`,
  topic: "hours",
  message: "Abren a las 8",
  createdAt: "2026-12-28T18:00:00Z",
});

describe("editHref", () => {
  it("abre la hoja del tema", () => {
    expect(editHref({ cafeId: "a", topic: "hours" })).toBe("/diario/cafeterias/a?desde=sugerencias&abre=horario");
    expect(editHref({ cafeId: "a", topic: "closed" })).toBe("/diario/cafeterias/a?desde=sugerencias&abre=basicos");
  });

  it("sin una parte clara solo abre la ficha", () => {
    expect(editHref({ cafeId: "a", topic: "other" })).toBe("/diario/cafeterias/a?desde=sugerencias");
  });
});

describe("topicOf", () => {
  it("un tema desconocido es otra cosa", () => {
    expect(topicOf("nuevo").key).toBe("other");
  });
});

describe("groupByCafe", () => {
  it("junta las de cada cafetería sin cambiar el orden", () => {
    const groups = groupByCafe([suggestion("1", "b"), suggestion("2", "a"), suggestion("3", "b")]);
    expect(groups.map((g) => [g.cafeName, g.items.map((s) => s.id)])).toEqual([
      ["Café b", ["1", "3"]],
      ["Café a", ["2"]],
    ]);
  });
});
