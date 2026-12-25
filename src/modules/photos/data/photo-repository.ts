import { isMissingFunction, RepositoryError, toRepositoryError } from "@/shared/lib/errors";
import { fetchAll } from "@/shared/lib/supabase/fetch-all";
import type { Database } from "@/shared/lib/supabase/database.types";
import type { AppSupabaseClient } from "@/shared/lib/supabase/types";
import { buildPhotoPath, buildPublicPath, CAFE_PHOTOS_BUCKET, privatePhotoUrl, VISIT_PHOTOS_BUCKET, type Photo, type PhotoOwnerType, type PhotoShare, type SharedPhoto } from "../domain/photo";

export interface PhotoRepository {
  listForOwner(ownerType: PhotoOwnerType, ownerId: string): Promise<Photo[]>;
  /** La primera foto de cada visita que esta sesión puede ver, por id de la visita. */
  listVisitCovers(): Promise<Record<string, string>>;
  upload(ownerType: PhotoOwnerType, ownerId: string, image: Blob, caption?: string): Promise<Photo>;
  remove(photo: Pick<Photo, "id" | "ownerType" | "storagePath" | "publicPath">): Promise<void>;
  /** Pone la foto primero (la portada) sin cambiar el orden de las demás. */
  makeCover(photo: Pick<Photo, "id" | "ownerType" | "ownerId">): Promise<void>;
  /** Comparte la foto de una visita o la vuelve privada. Solo un administrador puede publicarla. */
  setShare(photo: Pick<Photo, "id" | "storagePath" | "publicPath">, share: Exclude<PhotoShare, "declined">): Promise<void>;
  /** Lo compartido por todos, primero lo que falta revisar. Solo responde a administradores. */
  listShared(): Promise<SharedPhoto[]>;
  review(photoId: string, publish: boolean): Promise<void>;
  /** El archivo de la foto de una visita, o null si no existe o esta sesión no puede verla. */
  readPrivate(path: string): Promise<Blob | null>;
  /** Temporal: fotos de visitas que siguen en el almacén público. Solo responde a administradores. */
  countToMove(): Promise<number>;
  /** Temporal: mueve unas cuantas al almacén privado y dice cuántas faltan. */
  moveSome(limit: number): Promise<number>;
}

type PhotoRow = Database["public"]["Tables"]["photos"]["Row"];

/** Una hora: lo que tarda, a lo más, en dejar de abrir una foto que ya no se comparte. */
const SHORT_CACHE = "3600";

const isDuplicate = (error: { message: string }) => /already exists/i.test(error.message);

const bucketOf = (ownerType: PhotoOwnerType) => (ownerType === "visit" ? VISIT_PHOTOS_BUCKET : CAFE_PHOTOS_BUCKET);

/** Funciona igual con el cliente del navegador o del servidor (Liskov). */
export class SupabasePhotoRepository implements PhotoRepository {
  constructor(private readonly db: AppSupabaseClient) {}

  private publicUrl(path: string) {
    return this.db.storage.from(CAFE_PHOTOS_BUCKET).getPublicUrl(path).data.publicUrl;
  }

  private toPhoto(p: PhotoRow): Photo {
    return {
      id: p.id,
      ownerType: p.owner_type,
      ownerId: p.owner_id,
      storagePath: p.storage_path,
      // Sin la migración de fotos privadas la columna no llega.
      publicPath: p.public_path ?? null,
      url: p.owner_type === "visit" ? privatePhotoUrl(p.storage_path) : this.publicUrl(p.storage_path),
      caption: p.caption,
      isPublic: p.is_public,
      share: p.share_status,
    };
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
    return data.map((p) => this.toPhoto(p));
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
    for (const p of data) covers[p.owner_id] ??= privatePhotoUrl(p.storage_path);
    return covers;
  }

  async upload(ownerType: PhotoOwnerType, ownerId: string, image: Blob, caption?: string): Promise<Photo> {
    const id = crypto.randomUUID();
    const path = buildPhotoPath(ownerType, ownerId, id, image.type);
    const bucket = bucketOf(ownerType);
    const { error: uploadError } = await this.db.storage
      .from(bucket)
      .upload(path, image, { contentType: image.type, cacheControl: ownerType === "visit" ? SHORT_CACHE : "31536000", upsert: false });
    if (uploadError) throw toRepositoryError({ message: uploadError.message }, "No se pudo subir la foto");

    const { data, error } = await this.db
      .from("photos")
      .insert({ id, owner_type: ownerType, owner_id: ownerId, storage_path: path, caption: caption ?? null })
      .select("*")
      .single();
    if (error) {
      await this.db.storage.from(bucket).remove([path]);
      throw toRepositoryError(error, "No se pudo registrar la foto");
    }
    return this.toPhoto(data);
  }

  async remove(photo: Pick<Photo, "id" | "ownerType" | "storagePath" | "publicPath">): Promise<void> {
    // La copia pública primero: sin la foto ya nadie tendría permiso de borrarla.
    if (photo.publicPath) await this.removePublicCopy(photo.publicPath);
    const { error } = await this.db.from("photos").delete().eq("id", photo.id);
    if (error) throw toRepositoryError(error, "No se pudo borrar la foto");
    await this.db.storage.from(bucketOf(photo.ownerType)).remove([photo.storagePath]);
    // Temporal: puede ser una foto que todavía no se mueve al almacén privado.
    if (photo.ownerType === "visit") await this.db.storage.from(CAFE_PHOTOS_BUCKET).remove([photo.storagePath]);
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

  async setShare(photo: Pick<Photo, "id" | "storagePath" | "publicPath">, share: Exclude<PhotoShare, "declined">): Promise<void> {
    const save = async (publicPath?: string) => {
      const change = { share_status: share, ...(publicPath && { public_path: publicPath }) };
      const { error } = await this.db.from("photos").update(change).eq("id", photo.id).eq("owner_type", "visit");
      if (error) throw toRepositoryError(error, "No se pudo cambiar quién ve la foto");
    };
    if (share === "published") return this.withPublicCopy(photo, save);
    if (photo.publicPath) await this.removePublicCopy(photo.publicPath);
    await save();
  }

  async listShared(): Promise<SharedPhoto[]> {
    const { data, error } = await this.db.rpc("list_shared_photos");
    if (error) throw toRepositoryError(error, "No se pudieron cargar las fotos compartidas");
    return data.map((p) => ({
      id: p.id,
      url: privatePhotoUrl(p.storage_path),
      published: p.share_status === "published",
      cafeName: p.cafe_name,
      authorName: p.author_name,
      createdAt: p.created_at,
    }));
  }

  async review(photoId: string, publish: boolean): Promise<void> {
    const { data: photo, error: findError } = await this.db.rpc("list_shared_photos").eq("id", photoId).maybeSingle();
    if (findError) throw toRepositoryError(findError, "No se pudo revisar la foto");
    if (!photo) throw new RepositoryError("Esa foto ya no está compartida.");
    const save = async (publicPath?: string) => {
      const { error } = await this.db.rpc("review_photo", { p_photo_id: photoId, p_publish: publish, p_public_path: publicPath });
      if (error) throw toRepositoryError(error, "No se pudo revisar la foto");
    };
    if (publish) return this.withPublicCopy({ storagePath: photo.storage_path, publicPath: photo.public_path }, save);
    if (photo.public_path) await this.removePublicCopy(photo.public_path);
    await save();
  }

  async readPrivate(path: string): Promise<Blob | null> {
    const { data } = await this.db.storage.from(VISIT_PHOTOS_BUCKET).download(path);
    if (data) return data;
    // Temporal: las fotos que todavía no se mueven siguen en el almacén público.
    return (await this.db.storage.from(CAFE_PHOTOS_BUCKET).download(path)).data;
  }

  async countToMove(): Promise<number> {
    const { data, error } = await this.db.rpc("list_visit_files_to_move");
    if (error && isMissingFunction(error)) return 0;
    if (error) throw toRepositoryError(error, "No se pudieron revisar las fotos por mover");
    return data.length;
  }

  async moveSome(limit: number): Promise<number> {
    const { data, error } = await this.db.rpc("list_visit_files_to_move");
    if (error) throw toRepositoryError(error, "No se pudieron mover las fotos");
    const batch = data.slice(0, limit);
    for (const file of batch) await this.moveToPrivate(file);
    return data.length - batch.length;
  }

  private async moveToPrivate(file: { storage_path: string; photo_id: string | null; needs_public_copy: boolean }) {
    const path = file.storage_path;
    if (file.needs_public_copy && file.photo_id) await this.review(file.photo_id, true);
    const old = this.db.storage.from(CAFE_PHOTOS_BUCKET);
    const { data: image, error: readError } = await old.download(path);
    if (readError) throw toRepositoryError({ message: readError.message }, "No se pudo leer una foto");
    const { error: saveError } = await this.db.storage
      .from(VISIT_PHOTOS_BUCKET)
      .upload(path, image, { contentType: image.type, cacheControl: SHORT_CACHE, upsert: false });
    // Si un intento anterior ya la había guardado, solo falta borrar la vieja.
    if (saveError && !isDuplicate(saveError)) throw toRepositoryError({ message: saveError.message }, "No se pudo guardar una foto");
    const { error: removeError } = await old.remove([path]);
    if (removeError) throw toRepositoryError({ message: removeError.message }, "No se pudo borrar la foto anterior");
  }

  /** Copia la foto al almacén público y guarda su ruta; si no se puede guardar, borra la copia. */
  private async withPublicCopy(photo: Pick<Photo, "storagePath" | "publicPath">, save: (publicPath?: string) => Promise<void>) {
    if (photo.publicPath) return save();
    const image = await this.readPrivate(photo.storagePath);
    if (!image) throw new RepositoryError("No se pudo leer la foto para publicarla.");
    const publicPath = buildPublicPath(crypto.randomUUID(), image.type);
    const { error } = await this.db.storage
      .from(CAFE_PHOTOS_BUCKET)
      .upload(publicPath, image, { contentType: image.type, cacheControl: SHORT_CACHE, upsert: false });
    if (error) throw toRepositoryError({ message: error.message }, "No se pudo publicar la foto");
    try {
      await save(publicPath);
    } catch (failure) {
      await this.db.storage.from(CAFE_PHOTOS_BUCKET).remove([publicPath]);
      throw failure;
    }
  }

  private async removePublicCopy(publicPath: string) {
    const { error } = await this.db.storage.from(CAFE_PHOTOS_BUCKET).remove([publicPath]);
    if (error) throw toRepositoryError({ message: error.message }, "No se pudo quitar la foto de la ficha");
  }
}
