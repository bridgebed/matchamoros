"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/shared/lib/errors";

/** Ejecuta una Server Action desde un componente de cliente y guarda su resultado (DRY). */
export function useActionFeedback<T>() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult<T> | null>(null);

  function run(action: () => Promise<ActionResult<T>>, onSuccess?: (data: T) => void) {
    startTransition(async () => {
      const r = await action();
      setResult(r);
      if (r.ok) onSuccess?.(r.data);
    });
  }

  return { pending, result, run, reset: () => setResult(null) };
}
