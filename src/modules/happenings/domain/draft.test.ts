import { describe, expect, it } from "vitest";
import { draftErrors, draftToInput, draftToPreview, emptyDraft, HAPPENING_IDEAS, quickRanges, toDraft } from "./draft";
import { happeningInputSchema } from "./schemas";
import { EVENTO, PROMO, TEMPORADA } from "./test-kinds";

const TODAY = "2026-12-16"; // miércoles

describe("draftToInput", () => {
  it("un día: la fecha final es la misma y no guarda días de la semana", () => {
    const d = { ...emptyDraft(EVENTO, TODAY), title: "Jazz", weekdays: [1, 2] };
    expect(draftToInput(d)).toMatchObject({ startsOn: TODAY, endsOn: TODAY, weekdays: [], startsAt: "19:00", endsAt: "21:00" });
  });

  it("siempre: sin fecha final, aunque antes hubiera una; todo el día: sin horas", () => {
    const d = { ...emptyDraft(PROMO, TODAY), title: "2x1", endsOn: "2026-12-31", weekdays: [1] };
    expect(draftToInput(d)).toMatchObject({ endsOn: "", weekdays: [1], startsAt: "", endsAt: "" });
  });

  it("completa el enlace pegado sin https, y no toca los demás", () => {
    const link = (value: string) => draftToInput({ ...emptyDraft(PROMO, TODAY), link: value }).link;
    expect(link(" instagram.com/p/abc ")).toBe("https://instagram.com/p/abc");
    expect(link("http://sitio.mx")).toBe("http://sitio.mx");
    expect(link("javascript:alert(1)")).toBe("javascript:alert(1)"); // lo rechaza el esquema
    expect(link("")).toBe("");
  });

  it("ida y vuelta: lo guardado se edita y se guarda igual", () => {
    const saved = {
      id: "7b1f3c1e-0000-4000-8000-000000000001",
      kind: PROMO,
      title: "2x1",
      description: null,
      startsOn: "2026-12-01",
      endsOn: "2026-12-31",
      weekdays: [1, 5],
      startsAt: "16:00",
      endsAt: null,
      priceMxn: 80,
      link: null,
      isPublished: false,
    };
    expect(happeningInputSchema.parse(draftToInput(toDraft(saved)))).toEqual({ ...saved, kind: "promo" });
  });
});

describe("draftErrors", () => {
  it("pide lo que faltaría sin avisar", () => {
    const d = emptyDraft(PROMO, TODAY);
    expect(draftErrors(d)).toEqual({});
    expect(Object.keys(draftErrors({ ...d, mode: "range", endsOn: "" }))).toEqual(["endsOn"]);
    expect(Object.keys(draftErrors({ ...d, startsOn: "", allDay: false, startsAt: "" }))).toEqual(["startsOn", "startsAt"]);
  });
});

describe("draftToPreview", () => {
  it("aguanta un borrador a medias", () => {
    const p = draftToPreview({ ...emptyDraft(EVENTO, TODAY), startsOn: "", startsAt: "", priceMxn: "" }, TODAY);
    expect(p).toMatchObject({ title: "Tu título aquí", startsOn: TODAY, endsOn: TODAY, startsAt: null, endsAt: null, priceMxn: null });
  });
});

describe("quickRanges", () => {
  it("semana, finde y mes", () => {
    expect(quickRanges(TODAY)).toEqual([
      { label: "Esta semana", startsOn: TODAY, endsOn: "2026-12-20" },
      { label: "Este finde", startsOn: "2026-12-19", endsOn: "2026-12-20" },
      { label: "Todo diciembre", startsOn: "2026-12-01", endsOn: "2026-12-31" },
    ]);
  });

  it("a fin de mes ofrece el siguiente, también al cambiar de año", () => {
    expect(quickRanges("2026-12-21").at(-1)).toEqual({ label: "Todo enero", startsOn: "2027-01-01", endsOn: "2027-01-31" });
  });

  it("en domingo ya no ofrece la semana ni el finde", () => {
    expect(quickRanges("2026-12-20").map((r) => r.label)).toEqual(["Todo diciembre"]);
  });
});

describe("ideas rápidas", () => {
  it("todas quedan listas para guardar", () => {
    for (const idea of HAPPENING_IDEAS) {
      const kind = [EVENTO, PROMO, TEMPORADA].find((k) => k.key === idea.kindKey)!;
      const draft = idea.fill(kind, TODAY);
      expect(draftErrors(draft)).toEqual({});
      expect(happeningInputSchema.safeParse(draftToInput(draft)).success).toBe(true);
    }
  });
});
