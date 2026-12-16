import { describe, expect, it } from "vitest";
import { flushOutbox, memoryOutbox, type PendingVisit } from "./outbox";

const visit = (id: string, queuedAt: string): PendingVisit => ({
  id,
  payload: { id, cafeId: "c", visitedAt: "2026-12-16T08:00" },
  cafeName: "Café",
  queuedAt,
  lastError: null,
});

describe("flushOutbox", () => {
  it("sube en orden y vacía la cola", async () => {
    const outbox = memoryOutbox([visit("b", "2"), visit("a", "1")]);
    const sent: string[] = [];
    const r = await flushOutbox(outbox, async (p) => (sent.push(p.id), { ok: true, data: { id: p.id } }));
    expect(sent).toEqual(["a", "b"]);
    expect(r).toEqual({ sent: 2, failed: 0, offline: false });
    expect(await outbox.list()).toEqual([]);
  });

  it("se detiene sin red y conserva lo pendiente", async () => {
    const outbox = memoryOutbox([visit("a", "1"), visit("b", "2")]);
    let calls = 0;
    const r = await flushOutbox(outbox, async (p) => {
      if (++calls === 2) throw new TypeError("Failed to fetch");
      return { ok: true, data: { id: p.id } };
    });
    expect(r).toEqual({ sent: 1, failed: 0, offline: true });
    expect((await outbox.list()).map((v) => v.id)).toEqual(["b"]);
  });

  it("guarda el motivo si el servidor la rechaza y sigue con las demás", async () => {
    const outbox = memoryOutbox([visit("a", "1"), visit("b", "2")]);
    const r = await flushOutbox(outbox, async (p) =>
      p.id === "a" ? { ok: false, error: "Tu sesión expiró." } : { ok: true, data: { id: p.id } },
    );
    expect(r).toEqual({ sent: 1, failed: 1, offline: false });
    expect(await outbox.list()).toEqual([{ ...visit("a", "1"), lastError: "Tu sesión expiró." }]);
  });
});
