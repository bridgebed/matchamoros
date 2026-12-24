import { fitWithin, MAX_PHOTO_BYTES } from "../domain/photo";

/**
 * Reduce la foto a 1600 px y la convierte a WebP (o JPEG si el navegador
 * no puede codificar WebP, como algunas versiones de Safari).
 */
export async function resizeImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo procesar la imagen");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return encodeCanvas(canvas);
}

/** Convierte el lienzo a WebP (o JPEG) bajando la calidad hasta que quepa en el límite de Storage. */
export async function encodeCanvas(canvas: HTMLCanvasElement): Promise<Blob> {
  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

  for (const quality of [0.82, 0.7, 0.55]) {
    const webp = await encode("image/webp", quality);
    const blob = webp?.type === "image/webp" ? webp : await encode("image/jpeg", quality);
    if (blob && blob.size <= MAX_PHOTO_BYTES) return blob;
  }
  throw new Error("La foto sigue pesando más de 1 MB después de comprimirla");
}
