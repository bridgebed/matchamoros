import { describe, expect, it } from "vitest";
import { parseMapsAddress } from "./maps-address";

const PEDRO_CARDENAS = {
  address: "Av Pedro Cárdenas entre Av. Longoria y calle Jaumave",
  neighborhood: "Victoria",
  city: "Matamoros",
  postalCode: "87390",
  street: "Av Pedro Cárdenas",
  crossStreets: ["Av. Longoria", "calle Jaumave"],
};

describe("parseMapsAddress", () => {
  it("separa la dirección que se copia de Google Maps", () => {
    const text = "Av Pedro Cárdenas entre Av. Longoria y calle Jaumave, Victoria, 87390 Heroica Matamoros, Tamps.";
    expect(parseMapsAddress(text)).toEqual(PEDRO_CARDENAS);
    expect(parseMapsAddress(`Tim Hortons Pedro Cárdenas, ${text}`, { named: true })).toEqual(PEDRO_CARDENAS);
  });

  it("guarda el número pero busca solo la calle", () => {
    expect(parseMapsAddress("C. Sexta 120, Local 3, Zona Centro, 87300 Heroica Matamoros, Tamps.")).toEqual({
      address: "C. Sexta 120, Local 3",
      neighborhood: "Zona Centro",
      city: "Matamoros",
      postalCode: "87300",
      street: "C. Sexta",
      crossStreets: [],
    });
    expect(parseMapsAddress("Calle 6, 87300 Matamoros")).toMatchObject({ street: "Calle 6", neighborhood: null });
  });

  it("entiende las otras formas de decir entre qué calles está", () => {
    expect(parseMapsAddress("González 45, entre Calle 5 y 6, 87300 Matamoros")).toMatchObject({
      address: "González 45, entre Calle 5 y 6",
      neighborhood: null,
      street: "González",
      crossStreets: ["Calle 5", "Calle 6"],
    });
    expect(parseMapsAddress("Calle 6 esq. con Abasolo, Centro")).toMatchObject({
      address: "Calle 6 esq. con Abasolo",
      street: "Calle 6",
      crossStreets: ["Abasolo"],
    });
  });

  it("no toma como dirección un nombre o una calle suelta", () => {
    expect(parseMapsAddress("Lauro Villar")).toBeNull();
    expect(parseMapsAddress("Calle Sexta 120, Centro")).toBeNull();
    expect(parseMapsAddress("Café Uno", { named: true })).toBeNull();
    expect(parseMapsAddress("Café Uno, 87300 Matamoros", { named: true })).toBeNull();
  });
});
