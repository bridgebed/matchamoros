import type { AccessStatus, AppUser, CafeAssignment, TeamMember } from "../domain/user";

/** Salvo `listAssignments` y el equipo, solo responde a administradores: lo revisa la base de datos. */
export interface UserRepository {
  list(): Promise<AppUser[]>;
  countRequests(): Promise<number>;
  setAccess(userId: string, status: AccessStatus): Promise<void>;
  /** Borra la solicitud y su cuenta; ignora a quien ya no esté pendiente. Devuelve cuántas borró. */
  deleteRequests(userIds: string[]): Promise<number>;
  /** Qué cafeterías administra cada quien. Un administrador ve todas; los demás, solo las suyas. */
  listAssignments(cafeId?: string): Promise<CafeAssignment[]>;
  setManager(cafeId: string, userId: string, manages: boolean): Promise<void>;
  /** Equipo de la cafetería; vacío si quien pregunta no es su titular o el nivel no lo incluye. */
  listTeam(cafeId: string): Promise<TeamMember[]>;
  addMember(cafeId: string, email: string): Promise<void>;
  removeMember(cafeId: string, userId: string): Promise<void>;
}
