"use client";

/* eslint-disable @next/next/no-img-element -- vista previa local (blob:), next/image no aplica */
import { useEffect, useState } from "react";
import { StatusMessage } from "@/shared/ui/form";
import { QR_SIGN_SIZE, renderQrSign } from "./draw/qr-sign";
import { ImageActions, useSiteUrl } from "./post-output";

/** Letrero con el QR de la ficha pública, listo para imprimir o compartir. */
export function QrSign({ name, slug }: { name: string; slug: string }) {
  const url = useSiteUrl(`/c/${slug}`);
  const [image, setImage] = useState<{ url: string; file: File } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    let objectUrl: string | null = null;
    renderQrSign({ name, url, slug }).then(
      (file) => {
        if (!current) return;
        objectUrl = URL.createObjectURL(file);
        setImage({ url: objectUrl, file });
      },
      (error) => {
        console.error(error);
        if (current) setFailed(true);
      },
    );
    return () => {
      current = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [name, url, slug]);

  return (
    <>
      <p className="text-sm text-forest">Ponlo en el mostrador o en las mesas. Al escanearlo se abre la ficha con el menú, el horario y las promos.</p>
      {image ? (
        <img src={image.url} alt={`Letrero con el código QR de ${name}`} className="mx-auto w-full max-w-72 rounded-2xl shadow-soft" />
      ) : failed ? (
        <StatusMessage ok={false}>No se pudo crear el letrero. Revisa tu conexión e intenta de nuevo.</StatusMessage>
      ) : (
        <div
          style={{ aspectRatio: `${QR_SIGN_SIZE.width} / ${QR_SIGN_SIZE.height}` }}
          className="mx-auto w-full max-w-72 animate-pulse rounded-2xl bg-leaf motion-reduce:animate-none"
        />
      )}
      <ImageActions images={image ? [image] : []} disabled={!image} />
    </>
  );
}
