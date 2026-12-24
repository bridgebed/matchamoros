"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { APP_NAME } from "@/shared/lib/config";
import { Button, StatusMessage } from "@/shared/ui/form";
import { DownloadIcon } from "@/shared/ui/icons";
import { QrCode } from "./qr-code";

const useOrigin = () => useSyncExternalStore(() => () => undefined, () => window.location.origin, () => "");

/** Letrero para la barra: el QR con el que un cliente saca su tarjeta. Se descarga como imagen para imprimirlo. */
export function CounterSign({ slug, cafeName }: { slug: string; cafeName: string }) {
  const origin = useOrigin();
  const holder = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const url = `${origin}/tarjetas/${slug}`;

  async function download() {
    const svg = holder.current?.querySelector("svg");
    if (!svg) return;
    try {
      const blob = await drawSign(svg, cafeName);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `tarjeta-${slug}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <p>Ponlo en la barra. Quien lo escanee saca su tarjeta con solo escribir su nombre.</p>
      <div ref={holder} className="rounded-3xl bg-card p-4 shadow-soft">
        {origin ? <QrCode text={url} label={`Código QR para sacar la tarjeta de ${cafeName}`} className="w-60" /> : <div className="size-60" />}
      </div>
      <p className="break-all text-sm text-forest">{url}</p>
      <Button onClick={() => void download()} className="flex w-full items-center justify-center gap-2">
        <DownloadIcon size={20} />
        Descargar para imprimir
      </Button>
      {failed ? <StatusMessage ok={false}>No se pudo descargar. Toma una captura de pantalla.</StatusMessage> : null}
    </div>
  );
}

/** Media carta a buena resolución. */
const WIDTH = 1200;
const HEIGHT = 1600;

async function drawSign(svg: SVGSVGElement, cafeName: string): Promise<Blob> {
  await document.fonts.ready;
  const family = (selector: string) => getComputedStyle(document.querySelector(selector) ?? document.body).fontFamily;
  const serif = family(".font-serif");
  const sans = family("body");
  const color = getComputedStyle(document.documentElement);

  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", "800");
  copy.setAttribute("height", "800");
  copy.setAttribute("color", "#000");
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(copy.outerHTML)}`;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Sin canvas");
  context.fillStyle = color.getPropertyValue("--color-forest");
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = color.getPropertyValue("--color-paper");
  context.textAlign = "center";
  const line = (text: string, y: number, size: number, font: string) => {
    context.font = `600 ${size}px ${font}`;
    context.fillText(text, WIDTH / 2, y, WIDTH - 160);
  };
  line(cafeName, 200, 110, serif);
  line("Saca tu tarjeta de cliente frecuente", 300, 52, sans);
  context.fillStyle = "#fff";
  context.beginPath();
  context.roundRect(180, 390, 840, 840, 48);
  context.fill();
  context.drawImage(image, 200, 410, 800, 800);
  context.fillStyle = color.getPropertyValue("--color-paper");
  line("Escanéalo con la cámara de tu celular", 1360, 52, sans);
  line(APP_NAME, 1500, 48, serif);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Sin imagen"))), "image/png"));
}
