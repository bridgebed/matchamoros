import { describe, expect, it } from "vitest";
import { buildListCaption, defaultListTitle, listCandidates, type ListCafe } from "./lists";

const cafe = (id: string, opensAt: string, closesAt: string, highlights: string[] = []): ListCafe => ({
  id,
  name: id,
  neighborhood: null,
  city: "Matamoros",
  hours: [{ weekday: 0, opensAt, closesAt }],
  highlights,
});
const cafes = [cafe("Noche", "18:00", "01:00"), cafe("Alba", "07:30", "14:00", ["Wifi"]), cafe("Tarde", "08:00", "23:00")];
const pick = (kind: "temprano" | "tarde" | "caracteristica", day: 0 | 1 = 0) =>
  listCandidates(cafes, { kind, day, highlight: "Wifi" }).map((e) => [e.id, e.value]);

describe("listCandidates", () => {
  it("ordena por la hora en que abren", () => {
    expect(pick("temprano")).toEqual([["Alba", "7:30 a.m."], ["Tarde", "8 a.m."], ["Noche", "6 p.m."]]);
  });

  it("cerrar pasada la medianoche es más tarde que a las 11", () => {
    expect(pick("tarde")).toEqual([["Noche", "1 a.m."], ["Tarde", "11 p.m."], ["Alba", "2 p.m."]]);
  });

  it("deja fuera las que ese día cierran o no tienen la característica", () => {
    expect(pick("temprano", 1)).toEqual([]);
    expect(pick("caracteristica")).toEqual([["Alba", ""]]);
  });
});

it("el texto numera la lista y dice si abre o cierra", () => {
  const options = { kind: "temprano" as const, day: 0 as const, highlight: "" };
  const caption = buildListCaption(defaultListTitle(options), listCandidates(cafes, options), options.kind, "https://ejemplo.mx/directorio");
  expect(caption).toContain("Domingo tempranero ☕\n\n1. Alba, Matamoros (abre 7:30 a.m.)\n2.");
  expect(caption).toContain("ejemplo.mx/directorio (link en la bio)");
});
