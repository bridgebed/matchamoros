import { describe, expect, it } from "vitest";
import { EDIT_SHEETS, editCafeHref, QUICK_EDITS } from "./edit-links";

describe("editCafeHref", () => {
  it("lleva de dónde viene y qué hoja abrir", () => {
    expect(editCafeHref("a", "ficha", "eventos")).toBe("/diario/cafeterias/a?desde=ficha&abre=eventos");
    expect(editCafeHref("a", "ficha")).toBe("/diario/cafeterias/a?desde=ficha");
  });
});

describe("QUICK_EDITS", () => {
  it("solo ofrece hojas que se pueden abrir desde un enlace", () => {
    for (const { sheet } of QUICK_EDITS) expect(EDIT_SHEETS).toContain(sheet);
  });
});
