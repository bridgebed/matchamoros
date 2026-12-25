import { describe, expect, it } from "vitest";
import { DEFAULT_CENTER } from "@/shared/lib/config";
import {
  partStatus,
  describeGaps,
  findLikelyDuplicate,
  findProfileGaps,
  gapsOf,
  normalizeInstagram,
  profileProgress,
  PROFILE_PARTS,
  type ProfileFacts,
} from "./profile";

const empty: ProfileFacts = {
  lat: null,
  lng: null,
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

const complete: ProfileFacts = {
  lat: 25.88,
  lng: -97.5,
  address: "Calle 6",
  neighborhood: "Centro",
  priceLevel: 2,
  description: "Rica",
  phone: null,
  instagram: "x",
  website: null,
  hoursCount: 7,
  attributesCount: 3,
  menuCount: 1,
  photosCount: 1,
};

describe("profileProgress", () => {
  it("vacía: faltan todas las partes, en el orden de la ficha", () => {
    const p = profileProgress(empty);
    expect(p.done).toBe(0);
    expect(p.missing).toEqual([...PROFILE_PARTS]);
  });

  it("dice exactamente qué falta", () => {
    const p = profileProgress({ ...complete, priceLevel: null, neighborhood: " ", menuCount: 0, photosCount: 0 });
    expect(p.missing).toEqual(["ubicacion", "fotos", "menu", "basicos"]);
    expect(p.hint).toBe("Falta: fotos, menú, colonia y precio.");
    expect(p.title).toBe("Tu ficha va a la mitad");
    expect(describeGaps(gapsOf("basicos", p.gaps))).toBe("Falta: precio");
    expect(describeGaps(gapsOf("contacto", p.gaps))).toBeNull();
  });

  it("completa", () => {
    const p = profileProgress(complete);
    expect([p.done, p.total, p.missing]).toEqual([7, 7, []]);
  });
});

describe("findProfileGaps", () => {
  it("0,0 y el centro que pone el importador no son un pin", () => {
    expect(findProfileGaps({ ...complete, lat: 0, lng: 0 })).toEqual(["pin"]);
    expect(findProfileGaps({ ...complete, ...DEFAULT_CENTER })).toEqual(["pin"]);
  });

  it("las notas de Maps no cuentan como descripción lista", () => {
    const gaps = findProfileGaps({ ...complete, description: "4.7 en Maps (50 reseñas)", hoursCount: 0 });
    expect(describeGaps(gaps)).toBe("Falta: horario y quitar las notas de Maps");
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

describe("partStatus", () => {
  it("dice qué falta, o que ya está", () => {
    const gaps = ["horario", "direccion", "colonia"] as const;
    expect(partStatus("horario", gaps)).toEqual({ gap: "Sin capturar", state: "neutral" });
    expect(partStatus("ubicacion", gaps)).toEqual({ gap: "Falta: dirección y colonia", state: "neutral" });
    expect(partStatus("menu", gaps)).toEqual({ gap: null, state: "done" });
  });
});
