"use client";

import { useEffect, useState } from "react";
import type { PostBrand, PostFormat, PostStyle, Slide } from "../domain/content";
import { renderPost, type PostImage } from "./draw/render";

export interface PreviewImage extends PostImage {
  url: string;
}

/**
 * Vuelve a dibujar cuando cambia algo, con una pausa breve para no hacerlo en cada letra.
 * Las imágenes se dejan listas de antemano: Safari solo abre el menú de compartir
 * si se le entregan los archivos en el mismo toque.
 */
export function usePostImages(options: { slides: Slide[]; format: PostFormat; style: PostStyle; photoUrl: string | null; slug: string; brand?: PostBrand }) {
  const key = JSON.stringify(options);
  const [result, setResult] = useState<{ key: string; images: PreviewImage[]; error: string | null }>({ key: "", images: [], error: null });

  useEffect(() => {
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const images = await renderPost(JSON.parse(key));
        if (current) setResult({ key, images: images.map((i) => ({ ...i, url: URL.createObjectURL(i.file) })), error: null });
      } catch (error) {
        console.error(error);
        if (current) setResult({ key, images: [], error: "No se pudieron crear las imágenes. Revisa tu conexión e intenta de nuevo." });
      }
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [key]);

  const { images } = result;
  useEffect(() => () => images.forEach((i) => URL.revokeObjectURL(i.url)), [images]);

  return { images, error: result.error, pending: result.key !== key };
}
