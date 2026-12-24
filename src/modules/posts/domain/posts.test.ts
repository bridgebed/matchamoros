import { describe, expect, it } from "vitest";
import { buildCaption, buildSlides, EMPTY_TEXTS, happeningWhen, liveInfo, parseProducts, type PostCafe, type PostHappening } from "./content";
import { fitText, wrapText } from "./fit-text";

const cafe: PostCafe = {
  id: "c1",
  name: "Estación Nómada",
  slug: "estacion-nomada",
  neighborhood: "Zona Centro",
  city: "Matamoros",
  address: "C. Cinco",
  instagram: null,
  priceLevel: 2,
  hours: [1, 2, 3, 4, 5].map((weekday) => ({ weekday: weekday as 1, opensAt: "09:00", closesAt: "21:00" })),
  specialDays: [],
  highlights: ["Wifi", "Terraza"],
  menu: [],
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
const CAFE = { kind: "cafe" } as const;
const bare: PostCafe = { ...cafe, neighborhood: null, address: null, priceLevel: null, hours: [], highlights: [], hasLocation: false };

describe("buildSlides", () => {
  it("la nota solo sale si está escrita", () => {
    const kinds = (note: string) => buildSlides(cafe, CAFE, "post", { ...EMPTY_TEXTS, note }).map((s) => s.kind);
    expect(kinds("  ")).toEqual(["cover", "facts", "closing"]);
    expect(kinds("Buena música")).toEqual(["cover", "facts", "note", "closing"]);
  });

  it("no inventa datos que faltan", () => {
    const slides = buildSlides(bare, CAFE, "post", EMPTY_TEXTS);
    expect(slides).toHaveLength(2); // sin dirección ni horario no hay boleto
    const [cover, closing] = slides;
    expect(cover).toMatchObject({ eyebrow: "Ficha cafetera", place: "Matamoros" });
    expect(closing).toMatchObject({ sign: "¿Vamos?", body: "Todos sus datos.\nLink en la bio." });
  });

  it("una promo da una sola imagen, con precio y su frase", () => {
    expect(buildSlides(cafe, { kind: "promo", happening: promo }, "historia", EMPTY_TEXTS)).toEqual([
      { kind: "announcement", hook: "¡Sí hay!", title: "Galleta New York", rows: [], detail: "Todos los días · $45", where: "Estación Nómada, Zona Centro" },
    ]);
  });
});

describe("horario especial y avisos", () => {
  const nochebuena = { date: "2026-12-24", ranges: [{ opensAt: "08:00", closesAt: "15:00" }], note: "Nochebuena" };
  const navidad = { date: "2026-12-25", ranges: [], note: "Navidad" };
  const slide = (days: (typeof nochebuena)[], texts = EMPTY_TEXTS) => buildSlides(cafe, { kind: "horario", days }, "post", texts)[0];

  it("dice cada fecha completa, sus horas y el motivo", () => {
    expect(slide([nochebuena, navidad])).toMatchObject({
      hook: "Horario especial",
      title: "Nochebuena y Navidad",
      rows: [
        { label: "Jueves 24 dic", text: "8:00 a.m. – 3:00 p.m." },
        { label: "Viernes 25 dic", text: "Cerrado" },
      ],
    });
  });

  it("si solo cierra, lo dice en grande, y lo escrito a mano manda", () => {
    expect(slide([navidad])).toMatchObject({ hook: "Cerramos", title: "Navidad" });
    expect(slide([navidad], { ...EMPTY_TEXTS, hook: "Hoy descansamos" })).toMatchObject({ hook: "Hoy descansamos" });
  });

  it("el texto del post lleva las horas", () => {
    const caption = buildCaption(cafe, { kind: "horario", days: [nochebuena] }, { ...EMPTY_TEXTS, detail: "¡Felices fiestas!" }, "https://x.mx/c/a");
    expect(caption).toContain("Horario especial: Nochebuena\n🕒 Jueves 24 dic: 8:00 a.m. – 3:00 p.m.\n¡Felices fiestas!\n\n📍");
  });

  it("el menú junta lo elegido con lo escrito a mano", () => {
    const items = [{ id: "1", name: "Latte de calabaza", priceMxn: 65, seasonal: true }];
    const texts = { ...EMPTY_TEXTS, products: "Ponche navideño - $45\n\nPan de muerto" };
    expect(buildSlides(cafe, { kind: "menu", items }, "post", texts)[0]).toMatchObject({
      title: "Menú especial",
      rows: [
        { label: "Latte de calabaza", text: "$65" },
        { label: "Ponche navideño", text: "$45" },
        { label: "Pan de muerto", text: "" },
      ],
    });
    expect(parseProducts("Combo 2 cafés $99.50")).toEqual([{ label: "Combo 2 cafés", text: "$99.50" }]);
  });

  it("un aviso solo dice lo que se escribe", () => {
    expect(buildSlides(cafe, { kind: "aviso" }, "post", { ...EMPTY_TEXTS, headline: "Estrenamos terraza" })).toMatchObject([
      { hook: "¡Aviso!", title: "Estrenamos terraza", rows: [], detail: "" },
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
    const caption = buildCaption(cafe, CAFE, { ...EMPTY_TEXTS, tagline: "Café + ludoteca" }, "https://ejemplo.mx/c/estacion-nomada");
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
