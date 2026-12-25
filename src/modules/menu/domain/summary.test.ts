import { expect, it } from "vitest";
import { describeMenu } from "./summary";

const always = { availableFrom: null, availableUntil: null };

it("cuenta los productos y los de temporada", () => {
  expect(describeMenu([])).toBeNull();
  expect(describeMenu([always])).toBe("1 producto");
  expect(describeMenu([always, { ...always, availableUntil: "2026-12-31" }])).toBe("2 productos · 1 de temporada");
});
