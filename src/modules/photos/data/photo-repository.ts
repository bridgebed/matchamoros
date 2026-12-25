import { toRepositoryError } from "@/shared/lib/errors";
import { fetchAll } from "@/shared/lib/supabase/fetch-all";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import { buildPhotoPath, CAFE_PHOTOS_BUCKET, type Photo, type PhotoOwnerType, type PhotoShare, type SharedPhoto } from "../domain/photo";

export interface PhotoRepository {
  listForOwner(ownerType: PhotoOwnerType, ownerId: string): Promise<Photo[]>;
  /** La primera foto de cada visita que esta sesión puede ver, por id de la visita. */
  listVisitCovers(): Promise<Record<string, string>>;
  upload(ownerType: PhotoOwnerType, ownerId: string, image: Blob, caption?: string): Promise<Photo>;
  remove(photo: Pick<Photo, "id" | "storagePath">): Promise<void>;
  /** Pone la foto primero (la portada) sin cambiar el orden de las demás. */
  makeCover(photo: Pick<Photo, "id" | "ownerType" | "ownerId">): Promise<void>;
  /** Comparte la foto de una visita o la vuelve privada. Solo un administrador puede publicarla. */
  setShare(photoId: string, share: Exclude<PhotoShare, "declined">): Promise<void>;
  /** Lo compartido por todos, primero lo que falta revisar. Solo responde a administradores. */
  listShared(): Promise<SharedPhoto[]>;
  review(photoId: string, publish: boolean): Promise<void>;
}

/** Funciona igual con el cliente del navegador o del servidor (Liskov). */
export class SupabasePhotoRepository implements PhotoRepository {
  constructor(private readonly db: AppSupabaseClient) {}

  private publicUrl(path: string) {
    return this.db.storage.from(CAFE_PHOTOS_BUCKET).getPublicUrl(path).data.publicUrl;
  }

  async listForOwner(ownerType: PhotoOwnerType, ownerId: string): Promise<Photo[]> {
    const { data, error } = await this.db
      .from("photos")
      .select("*")
      .eq("owner_type", ownerType)
      .eq("owner_id", ownerId)
      .order("sort_order")
      .order("created_at");
    if (error) throw toRepositoryError(error, "No se pudieron cargar las fotos");
    return data.map((p) => ({
      id: p.id,
      ownerType: p.owner_type,
      ownerId: p.owner_id,
      storagePath: p.storage_path,
      url: this.publicUrl(p.storage_path),
      caption: p.caption,
      isPublic: p.is_public,
      share: p.share_status,
    }));
  }

  async listVisitCovers(): Promise<Record<string, string>> {
    const { data, error } = await fetchAll((from, to) =>
      this.db
        .from("photos")
        .select("owner_id, storage_path", { count: "exact" })
        .eq("owner_type", "visit")
        .order("sort_order")
        .order("created_at")
        .order("id")
        .range(from, to),
    );
    if (error) throw toRepositoryError(error, "No se pudieron cargar las fotos");
    const covers: Record<string, string> = {};
    for (const p of data) covers[p.owner_id] ??= this.publicUrl(p.storage_path);
    return covers;
  }

  async upload(ownerType: PhotoOwnerType, ownerId: string, image: Blob, caption?: string): Promise<Photo> {
    const id = crypto.randomUUID();
    const path = buildPhotoPath(ownerType, ownerId, id, image.type);
    const { error: uploadError } = await this.db.storage
      .from(CAFE_PHOTOS_BUCKET)
      .upload(path, image, { contentType: image.type, cacheControl: "31536000", upsert: false });
    if (uploadError) throw toRepositoryError({ message: uploadError.message }, "No se pudo subir la foto");

    const { data, error } = await this.db
      .from("photos")
      .insert({ id, owner_type: ownerType, owner_id: ownerId, storage_path: path, caption: caption ?? null })
      .select("*")
      .single();
    if (error) {
      await this.db.storage.from(CAFE_PHOTOS_BUCKET).remove([path]);
      throw toRepositoryError(error, "No se pudo registrar la foto");
    }
    return {
      id: data.id,
      ownerType: data.owner_type,
      ownerId: data.owner_id,
      storagePath: data.storage_path,
      url: this.publicUrl(data.storage_path),
      caption: data.caption,
      isPublic: data.is_public,
      share: data.share_status,
    };
  }

  async remove(photo: Pick<Photo, "id" | "storagePath">): Promise<void> {
    const { error } = await this.db.from("photos").delete().eq("id", photo.id);
    if (error) throw toRepositoryError(error, "No se pudo borrar la foto");
    await this.db.storage.from(CAFE_PHOTOS_BUCKET).remove([photo.storagePath]);
  }

  async makeCover(photo: Pick<Photo, "id" | "ownerType" | "ownerId">): Promise<void> {
    const { error: shiftError } = await this.db
      .from("photos")
      .update({ sort_order: 1 })
      .eq("owner_type", photo.ownerType)
      .eq("owner_id", photo.ownerId)
      .neq("id", photo.id);
    if (shiftError) throw toRepositoryError(shiftError, "No se pudo cambiar la portada");
    const { error } = await this.db.from("photos").update({ sort_order: 0 }).eq("id", photo.id);
    if (error) throw toRepositoryError(error, "No se pudo cambiar la portada");
  }

  async setShare(photoId: string, share: Exclude<PhotoShare, "declined">): Promise<void> {
    const { error } = await this.db.from("photos").update({ share_status: share }).eq("id", photoId).eq("owner_type", "visit");
    if (error) throw toRepositoryError(error, "No se pudo cambiar quién ve la foto");
  }

  async listShared(): Promise<SharedPhoto[]> {
    const { data, error } = await this.db.rpc("list_shared_photos");
    if (error) throw toRepositoryError(error, "No se pudieron cargar las fotos compartidas");
    return data.map((p) => ({
      id: p.id,
      url: this.publicUrl(p.storage_path),
      published: p.share_status === "published",
      cafeName: p.cafe_name,
      authorName: p.author_name,
      createdAt: p.created_at,
    }));
  }

  async review(photoId: string, publish: boolean): Promise<void> {
    const { error } = await this.db.rpc("review_photo", { p_photo_id: photoId, p_publish: publish });
    if (error) throw toRepositoryError(error, "No se pudo revisar la foto");
  }
}
