import { describe, expect, it } from "vitest";
import { DEFAULT_BRANDING } from "@/modules/cafe-style/domain";
import { toLocalMoment, type LocalMoment } from "@/modules/cafes/domain";
import { otherBranches } from "./branches";
import { buildFilters, passesFilters } from "./filters";
import { directionsLinks, distanceKm, formatDistance } from "./geo";
import { pickLucky } from "./lucky";
import { isEmptySearch, runDirectoryQuery } from "./query";
import { matchesQuery, normalizeText } from "./search";
import type { DirectoryCafe } from "./types";
import { EMPTY_URL_STATE, parseDirectoryParams, serializeDirectoryParams } from "./url-state";

const CENTER = { lat: 25.8697, lng: -97.5027 };
const wednesday10am: LocalMoment = { date: "2026-12-16", weekday: 3, minutes: 10 * 60 };
const wednesday11pm: LocalMoment = { date: "2026-12-16", weekday: 3, minutes: 23 * 60 };

const cafe = (over: Partial<DirectoryCafe>): DirectoryCafe => ({
  id: over.slug ?? "x",
  slug: "x",
  name: "Café",
  description: null,
  address: null,
  neighborhood: null,
  city: "Matamoros",
  phone: null,
  instagram: null,
  website: null,
  priceLevel: null,
  status: "active",
  lat: CENTER.lat,
  lng: CENTER.lng,
  hours: [{ weekday: 3, opensAt: "08:00", closesAt: "20:00" }],
  specialDays: [],
  attributes: {},
  menu: [],
  brandId: null,
  branding: DEFAULT_BRANDING,
  featured: false,
  photos: [],
  happenings: [],
  rating: null,
  ...over,
});

const pilea = cafe({
  slug: "pilea",
  name: "Pilea Barra de Café",
  neighborhood: "Modelo",
  lat: 25.871,
  lng: -97.489,
  priceLevel: 2,
  attributes: { wifi: true, board_games: true },
  menu: [{ name: "V60 Chiapas", categoryKey: "filtrado", tags: [], availableFrom: null, availableUntil: null, prices: [] }],
});
const risato = cafe({
  slug: "risato",
  name: "Risato Café",
  neighborhood: "Quinta Real",
  lat: 25.8594,
  lng: -97.53,
  priceLevel: 3,
  attributes: { wifi: true },
  menu: [{ name: "Matcha latte", categoryKey: "te_matcha", tags: ["avena"], availableFrom: null, availableUntil: null, prices: [] }],
});
const nativo = cafe({ slug: "nativo", name: "Nativo Café", status: "temporarily_closed", lat: 25.8679, lng: -97.5127 });
const luna = cafe({ slug: "luna", name: "Luna 83", status: "closed" });
const brownsville = cafe({ slug: "warbler", name: "Warbler", lat: 25.9017, lng: -97.4975 });
const all = [pilea, risato, nativo, luna, brownsville];

const filters = buildFilters(
  [
    { key: "bebidas", label: "Bebidas", parentKey: null },
    { key: "filtrado", label: "Métodos y filtrados", parentKey: "bebidas" },
    { key: "te_matcha", label: "Té y matcha", parentKey: "bebidas" },
  ],
  [
    { key: "wifi", label: "Wifi", group: "amenidades", type: "boolean", icon: null },
    { key: "board_games", label: "Juegos de mesa", group: "amenidades", type: "boolean", icon: null },
    { key: "noise_level", label: "Ruido", group: "ambiente", type: "enum", icon: null },
  ],
);
const f = (id: string) => filters.find((x) => x.id === id)!;
const query = (over: Partial<Parameters<typeof runDirectoryQuery>[1]> = {}) =>
  runDirectoryQuery(all, { text: "", filters: [], origin: CENTER, maxKm: null, now: wednesday10am, ...over });

describe("otherBranches", () => {
  const here = cafe({ slug: "aqui", brandId: "m" });
  const near = cafe({ slug: "cerca", brandId: "m", lat: CENTER.lat + 0.01 });
  const far = cafe({ slug: "lejos", brandId: "m", lat: CENTER.lat + 0.05 });
  const single = cafe({ slug: "sola" });

  it("junta las de la misma marca, de la más cercana a la más lejana", () => {
    expect(otherBranches(here, [far, single, here, near]).map((c) => c.slug)).toEqual(["cerca", "lejos"]);
  });
  it("no junta las que no tienen marca", () => {
    expect(otherBranches(single, [single, cafe({ slug: "otra" })])).toEqual([]);
  });
});

describe("geo", () => {
  it("mide distancias reales", () => {
    expect(distanceKm(CENTER, { lat: 25.9017, lng: -97.4975 })).toBeCloseTo(3.6, 1);
    expect(formatDistance(0.004)).toBe("10 m");
    expect(formatDistance(0.356)).toBe("360 m");
    expect(formatDistance(1.234)).toBe("1.2 km");
    expect(formatDistance(14.6)).toBe("15 km");
    expect(directionsLinks({ lat: 1, lng: 2 }).waze).toContain("ll=1,2");
  });
});

describe("búsqueda", () => {
  it("ignora acentos y mayúsculas y busca en el menú", () => {
    expect(normalizeText("Café ÑANDÚ")).toBe("cafe nandu");
    expect(matchesQuery(risato, "matcha avena")).toBe(true);
    expect(matchesQuery(pilea, "cafe modelo")).toBe(true);
    expect(matchesQuery(pilea, "matcha")).toBe(false);
  });
});

describe("filtros", () => {
  it("se generan desde categorías y atributos booleanos", () => {
    expect(filters.map((x) => x.id)).toEqual([
      "abierto",
      "hoy",
      "precio-1",
      "precio-2",
      "precio-3",
      "precio-4",
      "bebida-matcha",
      "bebida-filtrado",
      "bebida-te_matcha",
      "amenidad-wifi",
      "amenidad-board_games",
    ]);
  });

  it("precio es 'cualquiera de'; amenidades se piden todas", () => {
    const ctx = { now: wednesday10am };
    expect(passesFilters(pilea, [f("precio-2"), f("precio-3")], ctx)).toBe(true);
    expect(passesFilters(risato, [f("amenidad-wifi"), f("amenidad-board_games")], ctx)).toBe(false);
    expect(passesFilters(pilea, [f("amenidad-wifi"), f("amenidad-board_games")], ctx)).toBe(true);
    expect(passesFilters(risato, [f("bebida-matcha")], ctx)).toBe(true);
  });
});

describe("runDirectoryQuery", () => {
  it("ordena por cercanía y oculta las cerradas definitivamente", () => {
    expect(query().map((r) => r.cafe.slug)).toEqual(["nativo", "pilea", "risato", "warbler"]);
  });

  it("aplica distancia máxima, texto y 'abierto ahora'", () => {
    expect(query({ maxKm: 2 }).map((r) => r.cafe.slug)).toEqual(["nativo", "pilea"]);
    expect(query({ text: "risato" }).map((r) => r.cafe.slug)).toEqual(["risato"]);
    expect(query({ filters: [f("abierto")] }).map((r) => r.cafe.slug)).toEqual(["pilea", "risato", "warbler"]);
    expect(query({ filters: [f("abierto")], now: wednesday11pm })).toEqual([]);
  });
});

describe("Voy a tener suerte", () => {
  it("elige entre las abiertas dentro del radio", () => {
    const results = query();
    const pick = pickLucky(results, wednesday10am, 3, () => 0.99);
    expect(pick.ok && pick.result.cafe.slug).toBe("risato");
    expect(pickLucky(results, wednesday10am, 3, () => 0).ok && "pilea").toBe("pilea");
  });

  it("con otro horario ya filtrado no pide que esté abierta ahora", () => {
    expect(pickLucky(query({ text: "pilea" }), null).ok).toBe(true);
    expect(pickLucky(query({ text: "pilea" }), wednesday11pm).ok).toBe(false);
  });

  it("explica por qué no hay suerte", () => {
    expect(pickLucky(query(), wednesday11pm)).toEqual({ ok: false, reason: "none-open" });
    expect(pickLucky(query({ text: "warbler" }), wednesday10am, 1)).toEqual({ ok: false, reason: "none-near" });
  });
});

import { describeOpenState, openState } from "./status";

describe("estado y horario", () => {
  it("dice a qué hora cierra o vuelve a abrir", () => {
    expect(describeOpenState(pilea, wednesday10am)).toBe("Abierto · cierra 8:00 p.m.");
    expect(describeOpenState(pilea, wednesday11pm)).toMatch(/^Cerrado · abre .*8:00 a\.m\.$/);
    expect(describeOpenState(nativo, wednesday10am)).toBe("Cerrado temporalmente");
    expect(describeOpenState(cafe({ hours: [] }), wednesday10am)).toBe("Sin horario");
  });

  it("un día especial cambia el estado y el filtro 'abierto ahora'", () => {
    const closedToday = cafe({ specialDays: [{ date: "2026-12-16", ranges: [], note: null }] });
    expect(describeOpenState(closedToday, wednesday10am)).toBe("Cerrado · abre el miércoles 8:00 a.m.");
    expect(passesFilters(closedToday, [f("abierto")], { now: wednesday10am })).toBe(false);
    const early = cafe({ specialDays: [{ date: "2026-12-16", ranges: [{ opensAt: "08:00", closesAt: "15:00" }], note: null }] });
    expect(describeOpenState(early, wednesday10am)).toBe("Abierto · cierra 3:00 p.m.");
    const twoWeeksOff = cafe({
      specialDays: ["2026-12-16", "2026-12-23"].map((date) => ({ date, ranges: [], note: null })),
    });
    expect(describeOpenState(twoWeeksOff, wednesday10am)).toBe("Cerrado · abre el 30 dic 8:00 a.m.");
  });

  it("distingue abierto, cerrado, temporal y sin horario", () => {
    expect(openState(pilea, wednesday10am)).toBe("open");
    expect(openState(pilea, wednesday11pm)).toBe("closed");
    expect(openState(nativo, wednesday10am)).toBe("temporarily-closed");
    expect(openState(cafe({ hours: [] }), wednesday10am)).toBe("no-hours");
  });
});

describe("filtro de eventos y promos de hoy", () => {
  const promo = {
    id: "p",
    kind: { key: "promo", label: "Promo", hint: null, icon: "tag", color: "promo", defaultWhen: "always", hook: "¡Sí hay!" } as const,
    title: "2x1",
    description: null,
    startsOn: "2026-12-01",
    endsOn: null,
    weekdays: [3],
    startsAt: null,
    endsAt: null,
    priceMxn: null,
    link: null,
  };
  const hoy = buildFilters([], []).find((f) => f.id === "hoy")!;

  it("pasa si hay algo hoy y no si solo es otro día", () => {
    expect(hoy.test(cafe({ happenings: [promo] }), { now: wednesday10am })).toBe(true);
    expect(hoy.test(cafe({ happenings: [{ ...promo, weekdays: [4] }] }), { now: wednesday10am })).toBe(false);
    expect(hoy.test(cafe({}), { now: wednesday10am })).toBe(false);
  });
});

describe("estado del directorio en la dirección", () => {
  it("lee búsqueda, filtros y distancia, e ignora lo inválido", () => {
    expect(parseDirectoryParams({ q: "matcha", f: "abierto,precio-2,,abierto", km: "3" })).toEqual({
      text: "matcha",
      filterIds: ["abierto", "precio-2"],
      hours: null,
      maxKm: 3,
      view: "lista",
    });
    expect(parseDirectoryParams({ km: "7" }).maxKm).toBeNull();
    expect(parseDirectoryParams({ vista: "mapa" }).view).toBe("mapa");
    expect(parseDirectoryParams({ vista: "satelite" }).view).toBe("lista");
    expect(parseDirectoryParams({})).toEqual(EMPTY_URL_STATE);
  });

  it("escribe solo lo que hay, en orden estable, y se lee de vuelta igual", () => {
    expect(serializeDirectoryParams(EMPTY_URL_STATE)).toBe("");
    const query = serializeDirectoryParams({ text: " café ñ ", filterIds: ["precio-2", "abierto"], hours: null, maxKm: 5, view: "mapa" });
    expect(query).toBe("?q=caf%C3%A9+%C3%B1&f=abierto%2Cprecio-2&km=5&vista=mapa");
    expect(parseDirectoryParams(Object.fromEntries(new URLSearchParams(query)))).toEqual({
      text: "café ñ",
      filterIds: ["abierto", "precio-2"],
      hours: null,
      maxKm: 5,
      view: "mapa",
    });
  });
});

describe("productos de temporada", () => {
  const ponche = { name: "Ponche navideño", categoryKey: "te_matcha", tags: [], prices: [], availableFrom: "2026-12-16", availableUntil: "2026-12-24" };
  const cafes = [cafe({ slug: "a", menu: [ponche] })];
  const find = (now: LocalMoment) => runDirectoryQuery(cafes, { text: "ponche", filters: [], origin: CENTER, maxKm: null, now });

  it("sigue hasta las 11:59 p.m. de su último día, aunque en UTC ya sea mañana", () => {
    // 24 dic, 11:59 p.m. en Matamoros = 25 dic, 5:59 a.m. UTC.
    const lastMinute = toLocalMoment(new Date("2026-12-25T05:59:00Z"), "America/Matamoros");
    expect(find(lastMinute)).toHaveLength(1);
    expect(find(toLocalMoment(new Date("2026-12-25T06:00:00Z"), "America/Matamoros"))).toHaveLength(0);
  });

  it("no se adelanta la tarde anterior", () => {
    expect(find(toLocalMoment(new Date("2026-12-16T02:00:00Z"), "America/Matamoros"))).toHaveLength(0);
    expect(find(toLocalMoment(new Date("2026-12-16T06:00:00Z"), "America/Matamoros"))).toHaveLength(1);
  });
});

describe("isEmptySearch", () => {
  const day = (date: string): LocalMoment => ({ ...toLocalMoment(new Date("2026-12-28T18:00:00Z"), "America/Matamoros"), date });
  const ponche = { name: "Ponche", categoryKey: "especial", tags: [], prices: [], availableFrom: "2026-12-01", availableUntil: "2026-12-31" };
  const cafes = [cafe({ name: "Casa Lola", menu: [ponche] }), cafe({ name: "Barra Ida", status: "closed" })];

  it("es vacía solo si ninguna cafetería abierta al público lo tiene", () => {
    expect(isEmptySearch(cafes, "lola", day("2026-12-28"))).toBe(false);
    expect(isEmptySearch(cafes, "chai", day("2026-12-28"))).toBe(true);
    expect(isEmptySearch(cafes, "barra ida", day("2026-12-28"))).toBe(true);
  });

  it("un producto fuera de temporada ya no cuenta como encontrado", () => {
    expect(isEmptySearch(cafes, "ponche", day("2026-12-28"))).toBe(false);
    expect(isEmptySearch(cafes, "ponche", day("2027-01-05"))).toBe(true);
  });
});
