import { describe, expect, it } from "vitest";
import { buildCaption, buildSlides, EMPTY_TEXTS, happeningWhen, liveInfo, type PostCafe, type PostHappening } from "./content";
import { fitText, wrapText } from "./fit-text";

const cafe: PostCafe = {
  name: "Estación Nómada",
  slug: "estacion-nomada",
  neighborhood: "Zona Centro",
  city: "Matamoros",
  address: "C. Cinco",
  instagram: null,
  priceLevel: 2,
  hours: [1, 2, 3, 4, 5].map((weekday) => ({ weekday: weekday as 1, opensAt: "09:00", closesAt: "21:00" })),
  highlights: ["Wifi", "Terraza"],
  hasMenu: false,
  hasLocation: true,
  isPublished: true,
};
const promo: PostHappening = {
  id: "p1",
  kind: { key: "promo", label: "Promo", hint: null, icon: "tag", color: "promo", defaultWhen: "always", hook: "¡Sí hay!" },
  title: "Galleta New York",
  startsOn: "2026-12-21",
  endsOn: null,
  weekdays: [],
  startsAt: null,
  endsAt: null,
  priceMxn: 45,
};
const bare: PostCafe = { ...cafe, neighborhood: null, address: null, priceLevel: null, hours: [], highlights: [], hasLocation: false };

describe("buildSlides", () => {
  it("la nota solo sale si está escrita", () => {
    const kinds = (note: string) => buildSlides(cafe, null, "post", { ...EMPTY_TEXTS, note }).map((s) => s.kind);
    expect(kinds("  ")).toEqual(["cover", "facts", "closing"]);
    expect(kinds("Buena música")).toEqual(["cover", "facts", "note", "closing"]);
  });

  it("no inventa datos que faltan", () => {
    const slides = buildSlides(bare, null, "post", EMPTY_TEXTS);
    expect(slides).toHaveLength(2); // sin dirección ni horario no hay boleto
    const [cover, closing] = slides;
    expect(cover).toMatchObject({ eyebrow: "Ficha cafetera", place: "Matamoros" });
    expect(closing).toMatchObject({ sign: "¿Vamos?", body: "Todos sus datos.\nLink en la bio." });
  });

  it("una promo da una sola imagen, con precio y su frase", () => {
    expect(buildSlides(cafe, promo, "historia", EMPTY_TEXTS)).toEqual([
      { kind: "happening", hook: "¡Sí hay!", title: "Galleta New York", detail: "Todos los días · $45", where: "Estación Nómada, Zona Centro" },
    ]);
  });
});

describe("textos", () => {
  it("promete solo lo capturado", () => {
    expect(liveInfo(cafe)).toBe("Horario de hoy y cómo llegar");
    expect(liveInfo({ ...cafe, hasMenu: true })).toBe("Horario de hoy, menú y cómo llegar");
  });

  it("un evento de un día dice su fecha", () => {
    const event = { ...promo, endsOn: "2026-12-21", startsAt: "19:00" };
    expect(happeningWhen(event)).toBe("21 dic · desde 7:00 p.m.");
    expect(happeningWhen({ ...event, startsAt: null })).toBe("21 dic");
  });

  it("el texto del post lleva a la ficha", () => {
    const caption = buildCaption(cafe, null, { ...EMPTY_TEXTS, tagline: "Café + ludoteca" }, "https://ejemplo.mx/c/estacion-nomada");
    expect(caption).toContain("Estación Nómada\nCafé + ludoteca\n\n📍 C. Cinco, Zona Centro");
    expect(caption).toContain("ejemplo.mx/c/estacion-nomada (link en la bio)");
  });
});

describe("fitText", () => {
  const measure = (text: string, size: number) => text.length * size * 0.5;

  it("parte por palabras y respeta saltos", () => {
    expect(wrapText("uno dos\ntres", 4, (l) => l.length)).toEqual(["uno", "dos", "tres"]);
  });

  it("encoge antes de pasarse de renglones o de ancho", () => {
    const fit = fitText("Affogato Tea & Coffee", { width: 500, size: 120, maxLines: 2 }, measure);
    expect(fit.lines).toHaveLength(2);
    expect(fit.size).toBeLessThan(120);
    for (const line of fit.lines) expect(measure(line, fit.size)).toBeLessThanOrEqual(500);
  });

  it("reparte parejo los renglones si se le pide", () => {
    const options = { width: 13, size: 2, minSize: 2 };
    expect(fitText("Galleta New York", options, measure).lines).toEqual(["Galleta New", "York"]);
    expect(fitText("Galleta New York", { ...options, balance: true }, measure).lines).toEqual(["Galleta", "New York"]);
  });

  it("si ni al mínimo cabe, corta con puntos suspensivos", () => {
    const { lines } = fitText("una nota larguísima que no cabe", { width: 60, size: 20, minSize: 10, maxLines: 2 }, measure);
    expect(lines).toHaveLength(2);
    expect(lines[1].endsWith("…")).toBe(true);
    expect(measure(lines[1], 10)).toBeLessThanOrEqual(60);
  });
});
