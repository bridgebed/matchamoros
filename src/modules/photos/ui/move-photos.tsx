"use client";

import { useState } from "react";
import { Button, StatusMessage } from "@/shared/ui/form";
import { Card } from "@/shared/ui/page-shell";
import { useNotify } from "@/shared/ui/toast";
import { moveVisitPhotos } from "../actions/photo-actions";

/** Temporal: pasa al almacén privado las fotos de visitas que se subieron antes de que existiera. */
export function MovePhotos({ count }: { count: number }) {
  const [remaining, setRemaining] = useState(count);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const notify = useNotify();

  async function move() {
    setMoving(true);
    setError(null);
    try {
      for (let left = remaining; left > 0; ) {
        const result = await moveVisitPhotos();
        if (!result.ok) return setError(result.error);
        left = result.data.remaining;
        setRemaining(left);
      }
      notify("Las fotos ya son privadas");
    } catch {
      setError("Se cortó la conexión. Vuelve a tocar el botón para seguir donde se quedó.");
    } finally {
      setMoving(false);
    }
  }

  return (
    <Card>
      <div className="flex flex-col gap-3">
        <h2 className="font-serif text-xl font-semibold">Proteger fotos anteriores</h2>
        <p className="text-sm">
          {remaining === 1 ? "Falta 1 foto" : `Faltan ${remaining} fotos`} de visitas por pasar al almacén privado. Las publicadas siguen en su ficha.
        </p>
        <Button disabled={moving || remaining === 0} onClick={move}>
          {moving ? "Moviendo, no cierres esta página..." : "Mover fotos"}
        </Button>
        {error ? <StatusMessage ok={false}>{error}</StatusMessage> : null}
      </div>
    </Card>
  );
}
