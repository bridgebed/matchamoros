import { toRepositoryError } from "@/shared/lib/errors";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import type { AccessStatus, AppUser } from "../domain/user";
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
}
