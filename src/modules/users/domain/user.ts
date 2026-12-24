export type AccessStatus = "pending" | "approved" | "blocked";

/** Con estas solicitudes sin revisar ya no entran más; es el mismo número de requests_open() en la base. */
export const MAX_REQUESTS = 20;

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

/** Cafetería a cargo de una cuenta: puede editar su ficha, pero no publicarla ni ocultarla. */
export interface CafeAssignment {
  cafeId: string;
  cafeName: string;
  userId: string;
  userName: string;
}

/** Persona que edita la ficha de una cafetería. El titular lo asigna el administrador y puede agregar a los demás. */
export interface TeamMember {
  userId: string;
  name: string;
  email: string | null;
  isLead: boolean;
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
