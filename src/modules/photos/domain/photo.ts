export const CAFE_PHOTOS_BUCKET = "cafe-photos";
/** Almacén privado: sus archivos solo abren con sesión y permiso, en privatePhotoUrl(). */
export const VISIT_PHOTOS_BUCKET = "visit-photos";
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
  /** Copia pública, si es la foto de una visita y está publicada en la ficha. */
  publicPath: string | null;
  url: string;
  caption: string | null;
  isPublic: boolean;
  share: PhotoShare;
}

const extensionFor = (mimeType: string) => (mimeType === "image/webp" ? "webp" : "jpg");

/** Ruta en Storage: <tipo>/<id del dueño>/<id de la foto>.<ext> */
export function buildPhotoPath(ownerType: PhotoOwnerType, ownerId: string, photoId: string, mimeType: string) {
  return `${ownerType}/${ownerId}/${photoId}.${extensionFor(mimeType)}`;
}

/** Ruta de la copia pública de la foto de una visita. No dice de qué visita es. */
export function buildPublicPath(id: string, mimeType: string) {
  return `shared/${id}.${extensionFor(mimeType)}`;
}

/** Dirección dentro del sitio de la foto de una visita. Va sin ".webp" para que pase por el proxy y no la guarde el service worker. */
export function privatePhotoUrl(storagePath: string) {
  return `/diario/fotos/${storagePath.replace(/^visit\//, "").replace(".", "-")}`;
}

const PRIVATE_PHOTO = /^([0-9a-f-]{36})\/([0-9a-f-]{36})-(webp|jpg)$/;

/** Lo contrario de privatePhotoUrl(): la ruta en Storage, o null si la dirección no es válida. */
export function privatePhotoPath(visitId: string, file: string) {
  const match = PRIVATE_PHOTO.exec(`${visitId}/${file}`);
  return match ? `visit/${match[1]}/${match[2]}.${match[3]}` : null;
}

/** Escala para que el lado mayor no pase de `maxSide`, sin agrandar. */
export function fitWithin(width: number, height: number, maxSide = MAX_PHOTO_SIDE) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
