import { isMissingFunction, isMissingTable, toRepositoryError } from "@/shared/lib/errors";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import type { AccessStatus, AppUser, CafeAssignment, TeamMember } from "../domain/user";
import type { UserRepository } from "./user-repository";

export class SupabaseUserRepository implements UserRepository {
  constructor(private readonly db: AppSupabaseClient) {}

  async list(): Promise<AppUser[]> {
    const { data, error } = await this.db.rpc("list_users");
    if (error) throw toRepositoryError(error, "No se pudieron cargar los usuarios");
    return data.map((u) => ({
      id: u.id,
      name: u.display_name ?? u.email ?? "Sin nombre",
      email: u.email,
      instagram: u.instagram,
      requestNote: u.request_note,
      status: u.status,
      isAdmin: u.is_admin,
      createdAt: u.created_at,
      lastSignInAt: u.last_sign_in_at,
      visitCount: u.visit_count,
    }));
  }

  async countRequests(): Promise<number> {
    const { count, error } = await this.db
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending")
      .eq("is_admin", false);
    if (error) throw toRepositoryError(error, "No se pudieron contar las solicitudes");
    return count ?? 0;
  }

  async setAccess(userId: string, status: AccessStatus): Promise<void> {
    const { error } = await this.db.rpc("set_user_access", { p_user_id: userId, p_status: status });
    if (error) throw toRepositoryError(error, "No se pudo cambiar el acceso");
  }

  async deleteRequests(userIds: string[]): Promise<number> {
    const { data, error } = await this.db.rpc("delete_requests", { p_user_ids: userIds });
    if (error) throw toRepositoryError(error, "No se pudieron borrar las solicitudes");
    return data;
  }

  async listAssignments(cafeId?: string): Promise<CafeAssignment[]> {
    let query = this.db.from("cafe_managers").select("cafe_id, user_id, cafes(name), profiles!cafe_managers_user_id_fkey(display_name)").order("created_at");
    if (cafeId) query = query.eq("cafe_id", cafeId);
    const { data, error } = await query;
    // Sin la migración todavía no hay encargados; lo demás debe seguir abriendo.
    if (error && isMissingTable(error)) return [];
    if (error) throw toRepositoryError(error, "No se pudieron cargar los encargados");
    return data.map((m) => ({
      cafeId: m.cafe_id,
      cafeName: m.cafes?.name ?? "Cafetería",
      userId: m.user_id,
      userName: m.profiles?.display_name ?? "Sin nombre",
    }));
  }

  async setManager(cafeId: string, userId: string, manages: boolean): Promise<void> {
    const { error } = await this.db.rpc("set_cafe_manager", { p_cafe_id: cafeId, p_user_id: userId, p_manages: manages });
    if (error) throw toRepositoryError(error, "No se pudo cambiar quién la administra");
  }

  async listTeam(cafeId: string): Promise<TeamMember[]> {
    const { data, error } = await this.db.rpc("cafe_team", { p_cafe_id: cafeId });
    if (error && isMissingFunction(error)) return [];
    if (error) throw toRepositoryError(error, "No se pudo cargar el equipo");
    return data.map((m) => ({ userId: m.user_id, name: m.display_name ?? "Sin nombre", email: m.email, isLead: m.is_lead }));
  }

  async addMember(cafeId: string, email: string): Promise<void> {
    const { error } = await this.db.rpc("add_cafe_member", { p_cafe_id: cafeId, p_email: email });
    if (error) throw toRepositoryError(error, "No se pudo agregar");
  }

  async removeMember(cafeId: string, userId: string): Promise<void> {
    const { error } = await this.db.rpc("remove_cafe_member", { p_cafe_id: cafeId, p_user_id: userId });
    if (error) throw toRepositoryError(error, "No se pudo quitar");
  }
}
