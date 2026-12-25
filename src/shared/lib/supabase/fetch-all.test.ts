import { describe, expect, it, vi } from "vitest";
import { fetchAll } from "./fetch-all";

/** Tabla de `total` filas en un servidor que entrega máximo `cap` por consulta. */
const table = (total: number, cap: number) =>
  vi.fn(async (from: number, to: number) => ({
    data: Array.from({ length: total }, (_, i) => i).slice(from, Math.min(to + 1, from + cap)),
    error: null,
    count: total,
  }));

describe("fetchAll", () => {
  it("hace una sola consulta si todo cabe", async () => {
    const page = table(1000, 1000);
    expect((await fetchAll(page)).data).toHaveLength(1000);
    expect(page).toHaveBeenCalledTimes(1);
  });

  it("trae todas las filas, en orden y sin repetir, cuando pasan del tope", async () => {
    const page = table(2500, 1000);
    expect((await fetchAll(page)).data).toEqual(Array.from({ length: 2500 }, (_, i) => i));
    expect(page).toHaveBeenCalledTimes(3);
  });

  it("funciona aunque el tope del proyecto sea menor que la página", async () => {
    expect((await fetchAll(table(950, 400))).data).toHaveLength(950);
  });

  it("regresa vacío si no hay filas", async () => {
    expect(await fetchAll(table(0, 1000))).toEqual({ data: [], error: null });
  });

  it("si una página falla devuelve el error, no una lista a medias", async () => {
    const error = { code: "42501", message: "sin permiso" };
    const page = async (from: number) => (from === 0 ? { data: [1, 2], error: null, count: 4 } : { data: null, error, count: null });
    expect(await fetchAll(page, 2)).toEqual({ data: null, error });
  });

  it("termina bien si borran filas mientras se lee", async () => {
    const page = async (from: number) =>
      from === 0 ? { data: [1, 2], error: null, count: 3 } : { data: null, error: { code: "PGRST103" }, count: null };
    expect(await fetchAll(page, 2)).toEqual({ data: [1, 2], error: null });
  });
});
