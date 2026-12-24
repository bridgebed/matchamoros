export type AccessStatus = "pending" | "approved" | "blocked";

/** Cuenta vista desde el panel. Del diario de cada quien solo se sabe cuántas visitas tiene. */
export interface AppUser {
  id: string;
  name: string;
  email: string | null;
  instagram: string | null;
  requestNote: string | null;
  status: AccessStatus;
  isAdmin: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  visitCount: number;
}

/** Separa las cuentas como se muestran en el panel; los administradores van primero entre quienes tienen acceso. */
export function groupUsers(users: AppUser[]) {
  const active = users.filter((u) => u.isAdmin || u.status === "approved");
  return {
    requests: users.filter((u) => !u.isAdmin && u.status === "pending"),
    active: [...active.filter((u) => u.isAdmin), ...active.filter((u) => !u.isAdmin)],
    blocked: users.filter((u) => !u.isAdmin && u.status === "blocked"),
  };
}
