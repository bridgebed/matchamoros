import { describe, expect, it } from "vitest";
import { parseNominatim } from "./reverse-geocode";

describe("parseNominatim", () => {
  it("arma calle, número, colonia y ciudad", () => {
    expect(
      parseNominatim({ address: { road: "Calle 6", house_number: "120", suburb: "Zona Centro", city: "Heroica Matamoros" } }),
    ).toEqual({ address: "Calle 6 120", neighborhood: "Zona Centro", city: "Heroica Matamoros" });
  });

  it("prefiere el barrio a la zona y acepta pueblos", () => {
    expect(parseNominatim({ address: { road: "Av. Lauro Villar", neighbourhood: "Jardín", suburb: "X", town: "Valle Hermoso" } })).toEqual({
      address: "Av. Lauro Villar",
      neighborhood: "Jardín",
      city: "Valle Hermoso",
    });
  });

  it("sin calle ni colonia no sugiere nada", () => {
    expect(parseNominatim({ address: { city: "Matamoros" } })).toBeNull();
    expect(parseNominatim({ error: "Unable to geocode" })).toBeNull();
    expect(parseNominatim(null)).toBeNull();
  });
});
