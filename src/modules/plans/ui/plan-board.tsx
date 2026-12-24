"use client";

import { useOptimistic, useTransition } from "react";
import { Card } from "@/shared/ui/page-shell";
import { Switch } from "@/shared/ui/switch";
import { useNotify } from "@/shared/ui/toast";
import { setPlanFeature } from "../actions/plan-actions";
import { includes, PLAN_FEATURES, type Plan } from "../domain/plan";

/** Qué incluye cada nivel, con un interruptor por cosa. */
export function PlanBoard({ plans }: { plans: Plan[] }) {
  return (
    <>
      <p>Prende lo que incluye cada nivel. Lo que apagues deja de verse en las cafeterías de ese nivel, pero no se borra.</p>
      {plans.map((plan, i) => (
        <Card key={plan.key}>
          <h2 className="font-serif text-xl font-semibold">{plan.label}</h2>
          {i === 0 ? <p className="text-sm text-forest">El de todas las cafeterías, mientras no les asignes otro.</p> : null}
          <ul className="mt-2 divide-y divide-cream">
            {PLAN_FEATURES.filter((f) => !f.soon || includes(plan, f.key)).map((f) => (
              <li key={f.key} className="flex items-center justify-between gap-3 py-1">
                <span aria-hidden={!f.soon} className="font-semibold">
                  {f.label}
                </span>
                {f.soon ? (
                  <span className="flex min-h-11 items-center text-sm font-bold text-forest">Próximamente</span>
                ) : (
                  <FeatureSwitch plan={plan} feature={f} />
                )}
              </li>
            ))}
          </ul>
        </Card>
      ))}
      <p className="text-sm text-forest">El nivel de cada cafetería se elige en su ficha del diario.</p>
    </>
  );
}

function FeatureSwitch({ plan, feature }: { plan: Plan; feature: (typeof PLAN_FEATURES)[number] }) {
  const [on, setOn] = useOptimistic(includes(plan, feature.key));
  const [pending, startTransition] = useTransition();
  const notify = useNotify();
  return (
    <Switch
      hideLabel
      label={`${feature.label} en ${plan.label}`}
      checked={on}
      disabled={pending}
      onChange={(next) =>
        startTransition(async () => {
          setOn(next);
          const result = await setPlanFeature(plan.key, feature.key, next);
          if (!result.ok) notify(result.error);
        })
      }
    />
  );
}
