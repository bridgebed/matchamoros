import { describe, expect, it } from "vitest";
import { groupUsers, type AppUser } from "./user";

const user = (id: string, patch: Partial<AppUser>): AppUser => ({
  id,
  name: id,
  email: null,
  instagram: null,
  requestNote: null,
  status: "approved",
  isAdmin: false,
  createdAt: "2026-12-24T00:00:00Z",
  lastSignInAt: null,
  visitCount: 0,
  ...patch,
});

describe("groupUsers", () => {
  it("separa solicitudes, con acceso y sin acceso", () => {
    const groups = groupUsers([
      user("ana", { status: "pending" }),
      user("beto", {}),
      user("carla", { status: "blocked" }),
      user("omar", { isAdmin: true, status: "pending" }),
    ]);
    expect(groups.requests.map((u) => u.id)).toEqual(["ana"]);
    expect(groups.active.map((u) => u.id)).toEqual(["omar", "beto"]);
    expect(groups.blocked.map((u) => u.id)).toEqual(["carla"]);
  });
});
