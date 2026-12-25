import { describe, expect, it } from "vitest";
import { findUrl, isShortMapLink, parseMapPoint } from "./map-link";

describe("parseMapPoint", () => {
  it("lee coordenadas copiadas de Google Maps", () => {
    expect(parseMapPoint("25.879123, -97.504321")).toEqual({ lat: 25.879123, lng: -97.504321 });
    expect(parseMapPoint(" (25.879123,-97.504321) ")).toEqual({ lat: 25.879123, lng: -97.504321 });
    expect(parseMapPoint("125.5, -97.5")).toBeNull();
    expect(parseMapPoint("Calle 6, 120")).toBeNull();
  });

  it("prefiere el punto del lugar al centro de la pantalla", () => {
    const url = "https://www.google.com/maps/place/Caf%C3%A9/@25.88,-97.51,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d25.879123!4d-97.504321!16s";
    expect(parseMapPoint(url)).toEqual({ lat: 25.879123, lng: -97.504321 });
    expect(parseMapPoint(`Café Uno\n${url}`)).toEqual({ lat: 25.879123, lng: -97.504321 });
  });

  it("lee las otras formas del enlace", () => {
    const point = { lat: 25.87, lng: -97.5 };
    for (const url of [
      "https://www.google.com/maps/@25.87,-97.50,18z",
      "https://maps.google.com/?q=25.87,-97.50",
      "https://www.google.com/maps/search/?api=1&query=25.87%2C-97.50",
      "https://www.google.com/maps/search/25.87,+-97.50?entry=tts",
    ])
      expect(parseMapPoint(url)).toEqual(point);
  });

  it("ignora otros sitios y enlaces sin punto", () => {
    expect(parseMapPoint("https://ejemplo.com/maps/@25.87,-97.50,18z")).toBeNull();
    expect(parseMapPoint("https://maps.google.com/?q=Calle+6+Matamoros&ftid=0x1")).toBeNull();
  });
});

describe("isShortMapLink", () => {
  it("solo acepta los dominios cortos de Google, con https", () => {
    const short = (text: string) => isShortMapLink(findUrl(text)!);
    expect(short("Mira https://maps.app.goo.gl/abc123")).toBe(true);
    expect(short("http://maps.app.goo.gl/abc123")).toBe(false);
    expect(short("https://maps.app.goo.gl.malo.com/abc")).toBe(false);
  });
});
