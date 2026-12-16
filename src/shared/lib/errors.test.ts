import { describe, expect, it } from "vitest";
import { loadOrError, RepositoryError, toRepositoryError } from "./errors";

describe("toRepositoryError", () => {
  it("avisa de migraciones pendientes cuando falta una columna o tabla", () => {
    expect(toRepositoryError({ code: "42703", message: "column cafes.lat does not exist" }, "X").message).toMatch(/migraciones/);
    expect(toRepositoryError({ code: "PGRST205", message: "table not found" }, "X").message).toMatch(/migraciones/);
  });
});

describe("loadOrError", () => {
  it("convierte RepositoryError en mensaje y deja pasar otros errores", async () => {
    await expect(loadOrError(async () => 1)).resolves.toEqual({ data: 1, error: null });
    await expect(loadOrError(async () => { throw new RepositoryError("falló"); })).resolves.toEqual({ data: null, error: "falló" });
    await expect(loadOrError(async () => { throw new Error("otro"); })).rejects.toThrow("otro");
  });
});
