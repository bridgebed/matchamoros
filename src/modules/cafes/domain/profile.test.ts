import { describe, expect, it } from "vitest";
import { findLikelyDuplicate, normalizeInstagram, profileProgress, type ProfileFacts } from "./profile";

const empty: ProfileFacts = {
  address: null,
  neighborhood: null,
  priceLevel: null,
  description: null,
  phone: null,
  instagram: null,
  website: null,
  hoursCount: 0,
  attributesCount: 0,
  menuCount: 0,
  photosCount: 0,
};

describe("profileProgress", () => {
  it("pide primero el horario", () => {
    const p = profileProgress({ ...empty, instagram: "cafe" });
    expect(p.done).toBe(1);
    expect(p.total).toBe(7);
    expect(p.hint).toMatch(/^Lo más importante es el horario/);
  });

  it("lista lo que falta cuando ya hay horario", () => {
    const p = profileProgress({
      ...empty,
      address: "Calle 6",
      neighborhood: "Centro",
      priceLevel: 2,
      description: "Rica",
      instagram: "x",
      hoursCount: 7,
      attributesCount: 3,
    });
    expect(p.missing).toEqual(["menu", "fotos"]);
    expect(p.hint).toBe("Le falta: menú y fotos.");
    expect(p.title).toBe("Tu ficha va a la mitad");
  });
});

describe("normalizeInstagram", () => {
  it.each([
    ["@cafe.rio", "cafe.rio"],
    ["https://www.instagram.com/cafe.rio/?igsh=abc", "cafe.rio"],
    ["instagram.com/cafe_rio", "cafe_rio"],
    ["  cafe ", "cafe"],
  ])("%s → %s", (input, out) => expect(normalizeInstagram(input)).toBe(out));
});

describe("findLikelyDuplicate", () => {
  const cafes = [
    { id: "1", name: "Café del Río", lat: 25.8797, lng: -97.5042 },
    { id: "2", name: "Matcha Club", lat: 25.88, lng: -97.51 },
  ];

  it("avisa de un nombre parecido cerca", () => {
    const hit = findLikelyDuplicate("cafe del rio", { lat: 25.8799, lng: -97.5045 }, cafes);
    expect(hit?.cafe.id).toBe("1");
    expect(hit!.km).toBeLessThan(0.05);
  });

  it("avisa de cualquiera en el mismo punto", () => {
    expect(findLikelyDuplicate("Otra", { lat: 25.8797, lng: -97.5042 }, cafes)?.cafe.id).toBe("1");
  });

  it("no avisa si está lejos o no se parece", () => {
    expect(findLikelyDuplicate("Café del Río", { lat: 25.95, lng: -97.6 }, cafes)).toBeNull();
    expect(findLikelyDuplicate("Panadería", { lat: 25.881, lng: -97.506 }, cafes)).toBeNull();
    expect(findLikelyDuplicate("Café", null, cafes)).toBeNull();
  });
});
