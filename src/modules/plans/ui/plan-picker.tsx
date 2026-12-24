"use client";

import { useOptimistic, useTransition } from "react";
import { Segmented } from "@/shared/ui/segmented";
import { useNotify } from "@/shared/ui/toast";
import { assignPlan } from "../actions/plan-actions";
import type { Plan } from "../domain/plan";

/** Nivel de una cafetería (solo administrador). Se guarda al tocarlo. */
export function PlanPicker({ cafeId, plans, current }: { cafeId: string; plans: Plan[]; current: string }) {
  const [optimistic, setOptimistic] = useOptimistic(current);
  const [, startTransition] = useTransition();
  const notify = useNotify();
  return (
    <Segmented
      label="Nivel"
      options={plans.map((p) => ({ value: p.key, label: p.label }))}
      value={optimistic}
      onChange={(next) =>
        startTransition(async () => {
          setOptimistic(next);
          const result = await assignPlan(cafeId, next);
          notify(result.ok ? (result.message ?? "Listo") : result.error);
        })
      }
    />
  );
}
