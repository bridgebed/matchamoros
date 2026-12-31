import { describe, expect, it } from "vitest";
import { parseNominatim, parsePlaces, parseStreets, withoutHouseNumber } from "./nominatim";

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

describe("parsePlaces", () => {
  it("separa el nombre del resto y descarta lo que no trae punto", () => {
    expect(
      parsePlaces([
        { lat: "25.8791", lon: "-97.5042", display_name: "Calle 6, Zona Centro, Heroica Matamoros, Matamoros, Tamaulipas, México" },
        { display_name: "Sin punto" },
      ]),
    ).toEqual([{ name: "Calle 6", detail: "Zona Centro, Heroica Matamoros, Matamoros", point: { lat: 25.8791, lng: -97.5042 } }]);
    expect(parsePlaces({ error: "x" })).toEqual([]);
  });

  it("junta los tramos de la misma calle", () => {
    const row = (lat: string, cp: string) => ({ lat, lon: "-97.5", display_name: `Calle Sexta, Matamoros, Tamaulipas, ${cp}, México` });
    expect(parsePlaces([row("25.86", "87350"), row("25.85", "87350")]).map((p) => p.detail)).toEqual(["Matamoros, Tamaulipas, C.P. 87350"]);
  });
});

describe("parseStreets", () => {
  it("se queda con las calles y voltea las coordenadas del trazo", () => {
    const row = { lat: "25.85", lon: "-97.5", display_name: "Avenida Longoria, Matamoros" };
    const geojson = { type: "LineString", coordinates: [[-97.5, 25.85], [-97.51, 25.86]] };
    const streets = parseStreets([
      { ...row, category: "highway", geojson },
      { ...row, category: "shop", geojson: { type: "Point", coordinates: [-97.5, 25.85] } },
    ]);
    expect(streets.map((s) => s.line)).toEqual([[{ lat: 25.85, lng: -97.5 }, { lat: 25.86, lng: -97.51 }]]);
    expect(parseStreets({ error: "x" })).toEqual([]);
  });
});

describe("withoutHouseNumber", () => {
  it("quita el número exterior y respeta el nombre de la calle", () => {
    expect(withoutHouseNumber("Calle Sexta 120")).toBe("Calle Sexta");
    expect(withoutHouseNumber("Calle Sexta #120, Centro")).toBe("Calle Sexta, Centro");
    expect(withoutHouseNumber("5 de Mayo 14b")).toBe("5 de Mayo");
    expect(withoutHouseNumber("Lauro Villar")).toBe("Lauro Villar");
    expect(withoutHouseNumber("Calle 6 120")).toBe("Calle 6");
    expect(withoutHouseNumber("Calle 6")).toBe("Calle 6");
    expect(withoutHouseNumber("C. 6, Centro")).toBe("C. 6, Centro");
  });
});
