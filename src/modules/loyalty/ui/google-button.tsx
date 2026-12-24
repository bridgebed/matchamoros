"use client";

import { Button, StatusMessage } from "@/shared/ui/form";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { enterWithGoogle, saveWithGoogle } from "../actions/customer-actions";

/** `save` liga las tarjetas de esta sesión a Google; `enter` abre las que ya estaban guardadas. */
export function GoogleButton({ mode, label }: { mode: "save" | "enter"; label: string }) {
  const { pending, result, run } = useActionFeedback();
  return (
    <div className="flex flex-col gap-2">
      <Button variant={mode === "save" ? "primary" : "secondary"} disabled={pending} onClick={() => run(mode === "save" ? saveWithGoogle : enterWithGoogle)}>
        {pending ? "Abriendo Google..." : label}
      </Button>
      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
    </div>
  );
}
