import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { qrMatrix } from "./qr";

const fingerprint = (text: string) => {
  const grid = qrMatrix(text);
  return createHash("sha256").update(grid.map((r) => r.map((d) => (d ? 1 : 0)).join("")).join("\n")).digest("hex").slice(0, 16);
};

describe("qrMatrix", () => {
  it("crece con el texto y tiene tope", () => {
    expect(qrMatrix("https://m.mx/c/uno")).toHaveLength(25);
    expect(qrMatrix("a".repeat(213))).toHaveLength(57);
    expect(() => qrMatrix("a".repeat(214))).toThrow("demasiado largo");
  });

  // Huellas de códigos que se comprobaron con un lector (jsQR, versiones 1 a 10). Si cambian, hay que volver a leerlos.
  it("dibuja los mismos códigos que ya se comprobaron con un lector", () => {
    expect(fingerprint("https://matchamoros.mx/c/cafe-uno")).toBe("228aed691b346e10");
    expect(fingerprint("Café Ñandú ".repeat(12))).toBe("c89adae2a4e9c00a");
  });
});
