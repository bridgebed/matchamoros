import type { AccessStatus, AppUser, CafeAssignment } from "../domain/user";

/** Salvo `listAssignments`, solo responde a administradores: lo revisa la base de datos. */
export interface UserRepository {
  list(): Promise<AppUser[]>;
  countRequests(): Promise<number>;
  setAccess(userId: string, status: AccessStatus): Promise<void>;
  /** Borra la solicitud y su cuenta; ignora a quien ya no esté pendiente. Devuelve cuántas borró. */
  deleteRequests(userIds: string[]): Promise<number>;
  /** Qué cafeterías administra cada quien. Un administrador ve todas; los demás, solo las suyas. */
  listAssignments(cafeId?: string): Promise<CafeAssignment[]>;
  setManager(cafeId: string, userId: string, manages: boolean): Promise<void>;
}
