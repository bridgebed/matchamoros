import { refresh } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { runCafeAction } from "./actions";
import { invalidateDirectory } from "./cache-tags";
import { RepositoryError } from "./errors";

const session = vi.hoisted(() => ({ claims: {} as object | null }));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("./cache-tags", () => ({ invalidateDirectory: vi.fn() }));
vi.mock("./supabase/server", () => ({ createClient: async () => ({ auth: { getClaims: async () => ({ data: { claims: session.claims } }) } }) }));

const cafeId = "00000000-0000-4000-8000-000000000001";
const schema = z.object({ name: z.string().min(1, "Ponle nombre") });
const save = vi.fn(async () => ({ ok: true as const, data: undefined }));

describe("runCafeAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    session.claims = {};
  });

  it("guarda con los datos validados y actualiza las pantallas", async () => {
    expect(await runCafeAction(cafeId, schema, { name: "Uno", extra: 1 }, save)).toEqual({ ok: true, data: undefined });
    expect(save).toHaveBeenCalledWith(cafeId, { name: "Uno" });
    expect(refresh).toHaveBeenCalledOnce();
    expect(invalidateDirectory).toHaveBeenCalledOnce();
  });

  it("no llega a guardar con un id o datos inválidos, ni sin sesión", async () => {
    expect(await runCafeAction("x", schema, { name: "Uno" }, save)).toMatchObject({ ok: false, error: "Cafetería inválida." });
    expect(await runCafeAction(cafeId, schema, { name: "" }, save)).toMatchObject({ ok: false, fieldErrors: { name: ["Ponle nombre"] } });
    session.claims = null;
    expect(await runCafeAction(cafeId, schema, { name: "Uno" }, save)).toMatchObject({ ok: false, error: "Tu sesión expiró. Vuelve a entrar." });
    expect(save).not.toHaveBeenCalled();
  });

  it("si falla no actualiza nada", async () => {
    const fail = async () => {
      throw new RepositoryError("No se pudo");
    };
    expect(await runCafeAction(cafeId, schema, { name: "Uno" }, fail)).toEqual({ ok: false, error: "No se pudo" });
    expect(refresh).not.toHaveBeenCalled();
    expect(invalidateDirectory).not.toHaveBeenCalled();
  });
});
