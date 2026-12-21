"use client";

import { useOptimistic, useTransition } from "react";
import { Switch } from "@/shared/ui/switch";
import { useNotify } from "@/shared/ui/toast";
import { setCafePublished } from "../actions/cafe-actions";

/** Interruptor "Pública / Oculta" en el encabezado de la ficha. */
export function PublishSwitch({ cafeId, isPublished }: { cafeId: string; isPublished: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(isPublished);
  const [pending, startTransition] = useTransition();
  const notify = useNotify();

  return (
    <Switch
      checked={optimistic}
      disabled={pending}
      label={optimistic ? "Pública" : "Oculta"}
      onChange={(next) =>
        startTransition(async () => {
          setOptimistic(next);
          const result = await setCafePublished(cafeId, next);
          notify(result.ok ? (result.message ?? "Listo") : result.error);
        })
      }
    />
  );
}
