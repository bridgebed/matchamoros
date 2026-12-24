"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { parseCode } from "../domain";

/** Lado del cuadro que se analiza: suficiente para leer el código y ligero para celulares sencillos. */
const FRAME = 400;
const EVERY_MS = 150;
/** Lo que tarda el celular del cliente en quitar un código ya atendido. */
const SKIP_MS = 6000;

/**
 * Cámara que busca el código de un cliente. Lee con jsQR porque Safari en iPhone
 * no trae lector propio; se descarga solo al abrir esta pantalla. `skip` es el último código
 * atendido: al encender se ignora unos segundos, por si sigue frente a la cámara.
 */
export function Scanner({ onCode, skip }: { onCode: (code: string) => void; skip: string | null }) {
  const video = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const found = useEffectEvent(onCode);
  const isSkipped = useEffectEvent((code: string) => code === skip);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    async function start() {
      try {
        const [{ default: jsQR }, media] = await Promise.all([
          import("jsqr"),
          navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false }),
        ]);
        stream = media;
        const element = video.current;
        if (stopped || !element) return stop();
        element.srcObject = media;
        await element.play();

        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = FRAME;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        const startedAt = Date.now();
        const look = () => {
          if (stopped || !context) return;
          const side = Math.min(element.videoWidth, element.videoHeight);
          if (side > 0) {
            context.drawImage(element, (element.videoWidth - side) / 2, (element.videoHeight - side) / 2, side, side, 0, 0, FRAME, FRAME);
            const result = jsQR(context.getImageData(0, 0, FRAME, FRAME).data, FRAME, FRAME, { inversionAttempts: "dontInvert" });
            const code = result ? parseCode(result.data) : null;
            if (code && !(isSkipped(code) && Date.now() - startedAt < SKIP_MS)) return found(code);
          }
          timer = setTimeout(look, EVERY_MS);
        };
        look();
      } catch (error) {
        if (stopped) return;
        const denied = error instanceof DOMException && error.name === "NotAllowedError";
        setProblem(denied ? "Da permiso para usar la cámara, o escribe el código aquí abajo." : "No se pudo abrir la cámara. Escribe el código aquí abajo.");
      }
    }
    function stop() {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    }

    void start();
    return stop;
  }, []);

  return (
    <div className="relative flex aspect-square max-h-96 w-full items-end justify-center overflow-hidden rounded-[1.75rem] bg-ink text-paper">
      {problem ? (
        <p role="alert" className="m-auto max-w-64 text-center font-bold">
          {problem}
        </p>
      ) : (
        <>
          <video ref={video} muted playsInline aria-label="Cámara para leer el código" className="absolute inset-0 size-full object-cover" />
          <span aria-hidden className="absolute inset-0 m-auto aspect-square w-3/5 rounded-[1.75rem] border-4 border-paper" />
          <p className="relative mb-4 rounded-full bg-ink/80 px-4 py-2 font-bold">Apunta al código del cliente</p>
        </>
      )}
    </div>
  );
}
