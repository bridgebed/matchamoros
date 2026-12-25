import { fitWithin } from "@/modules/photos/domain";

const SIDE = 512;

/** Convierte la ilustración (SVG, PNG o foto) en un cuadro de 512 px con fondo transparente, sin recortarla. */
export async function renderBadgeImage(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    // Con <img> y no con createImageBitmap, que no abre archivos SVG.
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = SIDE;
    canvas.height = SIDE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo procesar la imagen");
    context.imageSmoothingQuality = "high";
    // Un SVG sin medidas puede decir 0. Se agranda lo chico: un SVG no pierde calidad.
    const ratio = image.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : 1;
    const { width, height } = fitWithin(SIDE * 4 * ratio, SIDE * 4, SIDE);
    context.drawImage(image, (SIDE - width) / 2, (SIDE - height) / 2, width, height);
    const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92));
    const webp = await encode("image/webp");
    // Safari no crea WebP; un JPEG perdería la transparencia.
    const blob = webp?.type === "image/webp" ? webp : await encode("image/png");
    if (!blob) throw new Error("No se pudo convertir la imagen");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}
