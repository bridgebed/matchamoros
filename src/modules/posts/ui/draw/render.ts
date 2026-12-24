import { SLIDE_LABEL, type PostFormat, type PostStyle, type Slide } from "../../domain/content";
import { drawSlide } from "./slides";
import { fontString } from "./text";
import { HAND, NUNITO } from "./theme";

export interface PostImage {
  file: File;
  label: string;
}

const FONT_FILES = { PostFraunces: "fraunces-soft-bold", PostRanchers: "ranchers", PostShrikhand: "shrikhand" };

let fonts: Promise<unknown> | null = null;

/** Letras de los posts: se bajan solo al abrir la pantalla, y una vez. */
export function loadFonts() {
  fonts ??= Promise.all([
    ...Object.entries(FONT_FILES).map(async ([family, file]) => {
      document.fonts.add(await new FontFace(family, `url(/fonts/${file}.woff2)`).load());
    }),
    ...[NUNITO(700), NUNITO(800), NUNITO(900), HAND].map((l) => document.fonts.load(fontString(l, 40), "Áñ")),
  ]).catch((error) => {
    fonts = null; // Sin señal: se reintenta en el siguiente cambio.
    throw error;
  });
  return fonts;
}

const bitmaps = new Map<string, Promise<ImageBitmap>>();

/** `fetch` y no <img>: una foto de otro dominio cargada con <img> bloquea la exportación del canvas. */
export function loadBitmap(url: string): Promise<ImageBitmap> {
  let bitmap = bitmaps.get(url);
  if (!bitmap) {
    bitmap = fetch(url).then(async (r) => {
      if (!r.ok) throw new Error("No se pudo cargar la foto");
      return createImageBitmap(await r.blob());
    });
    bitmap.catch(() => bitmaps.delete(url));
    bitmaps.set(url, bitmap);
  }
  return bitmap;
}

/** Dibuja todas las imágenes y las entrega como JPEG, el formato que pide Instagram. */
export async function renderPost(options: {
  slides: Slide[];
  format: PostFormat;
  style: PostStyle;
  photoUrl: string | null;
  slug: string;
}): Promise<PostImage[]> {
  const { slides, format, style, photoUrl, slug } = options;
  const [photo, logo] = await Promise.all([photoUrl ? loadBitmap(photoUrl) : null, loadBitmap("/brand/logo.png"), loadFonts()]);
  const images: PostImage[] = [];
  for (const [i, slide] of slides.entries()) {
    const canvas = document.createElement("canvas");
    drawSlide(canvas, slide, format, style, { photo, logo });
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    if (!blob) throw new Error("No se pudo crear la imagen");
    images.push({ file: new File([blob], `matchamoros-${slug}-${i + 1}.jpg`, { type: "image/jpeg" }), label: SLIDE_LABEL[slide.kind] });
  }
  return images;
}
