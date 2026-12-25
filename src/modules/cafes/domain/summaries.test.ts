import { describe, expect, it } from "vitest";
import { summarizeCafe } from "./summaries";

const empty = {
  address: null,
  neighborhood: null,
  priceLevel: null,
  status: "active" as const,
  description: null,
  instagram: null,
  phone: null,
  website: null,
  hours: [],
  specialDays: [],
};

describe("summarizeCafe", () => {
  it("junta lo capturado de cada parte", () => {
    const summary = summarizeCafe(
      {
        ...empty,
        address: "Calle 5 #10",
        neighborhood: "Centro",
        priceLevel: 2,
        status: "temporarily_closed",
        description: "Café de barrio",
        instagram: "casa.lola",
        website: "https://www.casalola.mx",
        specialDays: [
          { date: "2026-12-24", ranges: [], note: null },
          { date: "2027-01-06", ranges: [], note: null },
        ],
      },
      "2026-12-25",
    );
    expect(summary).toMatchObject({
      location: "Calle 5 #10, Centro",
      basics: "$$ · Cerrada temporalmente · Café de barrio",
      contact: "@casa.lola · casalola.mx",
    });
    // El que ya pasó no sale.
    expect(summary.specialDays).toContain("6 ene");
    expect(summary.specialDays).not.toContain(" · ");
  });

  it("recorta una descripción larga", () => {
    expect(summarizeCafe({ ...empty, description: "a".repeat(100) }, "2026-12-25").basics).toBe(`${"a".repeat(80)}...`);
  });

  it("sin datos queda vacío", () => {
    expect(summarizeCafe(empty, "2026-12-25")).toEqual({ location: "", schedule: "", specialDays: "", basics: "", contact: "" });
  });
});
