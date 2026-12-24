import type { AccessStatus, AppUser } from "../domain/user";

/** Solo responde a administradores: lo revisa la base de datos. */
export interface UserRepository {
  list(): Promise<AppUser[]>;
  countRequests(): Promise<number>;
  setAccess(userId: string, status: AccessStatus): Promise<void>;
  /** Borra la solicitud y su cuenta; ignora a quien ya no esté pendiente. Devuelve cuántas borró. */
  deleteRequests(userIds: string[]): Promise<number>;
}
