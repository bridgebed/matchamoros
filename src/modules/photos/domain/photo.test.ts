import { describe, expect, it } from "vitest";
import { buildPhotoPath, fitWithin, privatePhotoPath, privatePhotoUrl } from "./photo";

describe("fitWithin", () => {
  it("reduce fotos grandes conservando proporción y no agranda las chicas", () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3024, 4032)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
});

describe("buildPhotoPath", () => {
  it("usa la extensión según el formato", () => {
    expect(buildPhotoPath("cafe", "c1", "p1", "image/webp")).toBe("cafe/c1/p1.webp");
    expect(buildPhotoPath("cafe", "c1", "p1", "image/jpeg")).toBe("cafe/c1/p1.jpg");
  });
});

describe("privatePhotoUrl", () => {
  const visit = "0b0e7a52-6c1f-4a55-9f55-0d6c1a2b3c4d";
  const photo = "7f9d2f0e-1111-4222-8333-444455556666";

  it("da una dirección sin extensión que se convierte de vuelta en la ruta", () => {
    const path = buildPhotoPath("visit", visit, photo, "image/webp");
    expect(privatePhotoUrl(path)).toBe(`/diario/fotos/${visit}/${photo}-webp`);
    expect(privatePhotoPath(visit, `${photo}-webp`)).toBe(path);
  });

  it("rechaza direcciones que no son de la foto de una visita", () => {
    expect(privatePhotoPath("..", `${photo}-webp`)).toBeNull();
    expect(privatePhotoPath(visit, `${photo}-svg`)).toBeNull();
    expect(privatePhotoPath(visit, `../${photo}-webp`)).toBeNull();
  });
});
