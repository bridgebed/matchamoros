import { describe, expect, it } from "vitest";
import { LOCATION_PENDING_NOTE, normalizeInstagram, parseImportText, planImport } from "./import";

const base = { address: null, neighborhood: null, instagram: null, phone: null, website: null, price_level: null };
const rows = [
  { ...base, name: "Pilea Barra de Café", neighborhood: "Modelo", lat: 25.8710289, lng: -97.488991, instagram: "pileacafe.mx", notes: "Espresso bar" },
  { ...base, name: "Nativo Café", lat: 25.8679, lng: -97.5126, notes: "TEMPORALMENTE CERRADO según Maps. Juegos de mesa" },
  { ...base, name: "Luna 83 café y bistró", lat: 25.864, lng: -97.505, notes: "CERRADO PERMANENTEMENTE según Maps." },
  { ...base, name: "Plaza 8", lat: null, lng: null, notes: "Maps dice que el lugar ya no existe" },
  { ...base, name: "Warbler Coffee Co.", address: "540 E Monroe St, Brownsville, TX 78520", lat: null, lng: null, website: "http://www.warblercoffee.com/", notes: "Brownsville" },
  { ...base, name: "Vagón Negro", lat: 25.885, lng: -97.507, website: "no es url", notes: null },
  { ...base, name: "Pilea barra de cafe", lat: 25.87, lng: -97.48, notes: null },
  { name: "" },
];

describe("planImport", () => {
  const plan = planImport(rows, ["vagon-negro"], { publishReady: true });
  const byName = (n: string) => plan.find((p) => p.name === n)!;

  it("crea las nuevas y publica solo las abiertas con ubicación", () => {
    const pilea = byName("Pilea Barra de Café");
    expect(pilea.action).toBe("create");
    if (pilea.action !== "create") return;
    expect(pilea.input).toMatchObject({ slug: "pilea-barra-de-cafe", isPublished: true, status: "active", city: "Matamoros", instagram: "pileacafe.mx" });
  });

  it("detecta cerradas por las notas", () => {
    const nativo = byName("Nativo Café");
    const luna = byName("Luna 83 café y bistró");
    expect(nativo.action === "create" && nativo.input.status).toBe("temporarily_closed");
    expect(nativo.action === "create" && nativo.input.isPublished).toBe(false);
    expect(luna.action === "create" && luna.input.status).toBe("closed");
    expect(byName("Plaza 8").action === "create" && (byName("Plaza 8") as { input: { status: string } }).input.status).toBe("closed");
  });

  it("sin ubicación: oculta, con aviso, y toma la ciudad de la dirección", () => {
    const w = byName("Warbler Coffee Co.");
    expect(w.action).toBe("create");
    if (w.action !== "create") return;
    expect(w.input.isPublished).toBe(false);
    expect(w.input.city).toBe("Brownsville");
    expect(w.input.description).toContain(LOCATION_PENDING_NOTE);
    expect(w.warnings).toEqual(["Sin ubicación: se crea oculta", "En Brownsville"]);
  });

  it("salta duplicados del catálogo y de la misma lista", () => {
    expect(byName("Vagón Negro")).toMatchObject({ action: "skip", reason: "Ya existe en tu catálogo" });
    expect(byName("Pilea barra de cafe")).toMatchObject({ action: "skip" });
    expect(plan.at(-1)).toMatchObject({ action: "skip", name: "" });
  });

  it("respeta no publicar nada", () => {
    expect(planImport(rows.slice(0, 1), [], { publishReady: false })[0]).toMatchObject({ input: { isPublished: false } });
  });
});

describe("parseImportText", () => {
  it("acepta arreglo, objeto con cafes y bloque de código", () => {
    expect(parseImportText('[{"name":"A"}]')).toEqual({ rows: [{ name: "A" }] });
    expect(parseImportText('{"cafes":[{"name":"A"}]}')).toEqual({ rows: [{ name: "A" }] });
    expect(parseImportText('```json\n[{"name":"A"}]\n```')).toEqual({ rows: [{ name: "A" }] });
  });

  it("explica errores", () => {
    expect(parseImportText("")).toHaveProperty("error");
    expect(parseImportText("{nope")).toHaveProperty("error");
    expect(parseImportText('{"a":1}')).toHaveProperty("error");
  });
});

it("normaliza instagram", () => {
  expect(normalizeInstagram("@pilea")).toBe("pilea");
  expect(normalizeInstagram("https://www.instagram.com/taiyaki_inc/?hl=es")).toBe("taiyaki_inc");
  expect(normalizeInstagram(" ")).toBeNull();
});
