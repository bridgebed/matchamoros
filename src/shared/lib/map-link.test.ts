import { describe, expect, it } from "vitest";
import { findUrl, isShortMapLink, mapLinkLabel, parseMapPoint } from "./map-link";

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

describe("mapLinkLabel", () => {
  const label = (url: string) => mapLinkLabel(new URL(url));
  it("lee el nombre y la dirección cuando el enlace no trae el punto", () => {
    const url = "https://www.google.com/maps/place/Tim+Hortons,+Av+Pedro+C%C3%A1rdenas,+87390+Matamoros/data=!4m2!3m1!1s0x866f:0x7d70";
    expect(parseMapPoint(url)).toBeNull();
    expect(label(url)).toBe("Tim Hortons, Av Pedro Cárdenas, 87390 Matamoros");
    expect(label("https://maps.google.com/?q=Caf%C3%A9+Uno,+Calle+6&ftid=0x1")).toBe("Café Uno, Calle 6");
  });

  it("no confunde unas coordenadas ni otro sitio con un nombre", () => {
    expect(label("https://maps.google.com/?q=25.87,-97.50")).toBeNull();
    expect(label("https://ejemplo.com/maps/place/Uno")).toBeNull();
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
