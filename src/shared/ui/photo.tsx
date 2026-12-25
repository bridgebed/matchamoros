"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * Foto pública de Supabase en el tamaño que pide la pantalla (la original mide hasta 1600 px).
 * `sizes` es el ancho al que se ve, p. ej. "160px" o "100vw"; el alto y el recorte van en `className`.
 * Si Vercel no puede reducirla (p. ej. se acabó la cuota gratis del mes), muestra la original.
 */
export function Photo({
  src,
  alt = "",
  sizes,
  className,
  eager = false,
  placeholderSrc = null,
}: {
  src: string;
  alt?: string;
  sizes: string;
  className: string;
  eager?: boolean;
  /** Una versión que ya está descargada, para mostrarla mientras llega esta. */
  placeholderSrc?: string | null;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return (
    <Image
      src={src}
      alt={alt}
      // Solo la proporción de referencia: el tamaño real lo da `className`.
      width={640}
      height={480}
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      unoptimized={failedSrc === src}
      onError={() => setFailedSrc(src)}
      style={placeholderSrc ? { background: `center / cover url("${placeholderSrc}")` } : undefined}
      className={className}
    />
  );
}
