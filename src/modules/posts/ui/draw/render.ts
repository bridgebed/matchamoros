import { DEFAULT_STYLE, type CafeColor } from "@/modules/cafe-style/domain";
import { SLIDE_LABEL, type PostBrand, type PostFormat, type PostStyle, type Slide } from "../../domain/content";
import { drawSlide } from "./slides";
import { fontString } from "./text";
import { brandTheme, HAND, NUNITO, THEMES, type Theme } from "./theme";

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

/** Los tonos de un color de la app, leídos de `globals.css`. */
function colorTones(color: CafeColor): Pick<Theme, "forest" | "leaf"> {
  const probe = document.createElement("div");
  probe.dataset.cafeColor = color;
  document.body.append(probe);
  const css = getComputedStyle(probe);
  const colors = { forest: css.getPropertyValue("--color-forest").trim(), leaf: css.getPropertyValue("--color-leaf").trim() };
  probe.remove();
  return colors;
}

export interface PostDesign {
  slides: Slide[];
  format: PostFormat;
  style: PostStyle;
  color: CafeColor;
  /** La foto de la portada o el fondo de un anuncio. */
  photoUrl: string | null;
  slug: string;
  brand?: PostBrand;
}

/** Dibuja todas las imágenes y las entrega como JPEG, el formato que pide Instagram. */
export async function renderPost({ slides, format, style, color, photoUrl, slug, brand }: PostDesign): Promise<PostImage[]> {
  const logoUrl = brand ? brand.logoUrl : "/brand/logo.png";
  const theme = color === DEFAULT_STYLE.color ? THEMES[style] : brandTheme(THEMES[style], colorTones(color));
  const [photo, logo] = await Promise.all([photoUrl ? loadBitmap(photoUrl) : null, logoUrl ? loadBitmap(logoUrl) : null, loadFonts()]);
  const signedBy = brand ? { author: brand.name, byline: "De parte de" } : { author: "@matchamoros", byline: "Del diario de" };
  const images: PostImage[] = [];
  for (const [i, slide] of slides.entries()) {
    const canvas = document.createElement("canvas");
    drawSlide(canvas, slide, format, theme, { photo, logo, ...signedBy });
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    if (!blob) throw new Error("No se pudo crear la imagen");
    images.push({ file: new File([blob], `matchamoros-${slug}-${i + 1}.jpg`, { type: "image/jpeg" }), label: SLIDE_LABEL[slide.kind] });
  }
  return images;
}
