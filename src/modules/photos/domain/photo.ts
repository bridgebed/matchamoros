export const CAFE_PHOTOS_BUCKET = "cafe-photos";
export const MAX_PHOTO_SIDE = 1600;
export const MAX_PHOTO_BYTES = 1024 * 1024;

/** Tope por visita para quien no es administrador; la base de datos aplica el mismo (limit_visit_photos). */
export const MAX_VISIT_PHOTOS = 6;

/** Tope en la ficha para los encargados de la cafetería; la base de datos aplica el mismo (limit_cafe_photos). */
export const MAX_CAFE_PHOTOS = 20;

export type PhotoOwnerType = "cafe" | "menu_item" | "visit" | "happening";

/**
 * Las fotos de una visita son privadas hasta que su dueño las comparte ("proposed")
 * y un administrador las publica en la ficha o decide no hacerlo ("declined").
 */
export type PhotoShare = "private" | "proposed" | "published" | "declined";

/** Foto que alguien compartió para la ficha de una cafetería, como la ve el administrador. */
export interface SharedPhoto {
  id: string;
  url: string;
  published: boolean;
  cafeName: string;
  authorName: string | null;
  createdAt: string;
}

export interface Photo {
  id: string;
  ownerType: PhotoOwnerType;
  ownerId: string;
  storagePath: string;
  url: string;
  caption: string | null;
  isPublic: boolean;
  share: PhotoShare;
}

/** Ruta en Storage: <tipo>/<id del dueño>/<id de la foto>.<ext> */
export function buildPhotoPath(ownerType: PhotoOwnerType, ownerId: string, photoId: string, mimeType: string) {
  const ext = mimeType === "image/webp" ? "webp" : "jpg";
  return `${ownerType}/${ownerId}/${photoId}.${ext}`;
}

/** Escala para que el lado mayor no pase de `maxSide`, sin agrandar. */
export function fitWithin(width: number, height: number, maxSide = MAX_PHOTO_SIDE) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
