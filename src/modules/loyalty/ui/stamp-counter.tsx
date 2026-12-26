"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { formatRelativeDays, formatShortDate, toLocalInputValue } from "@/shared/lib/datetime";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { formatMxn } from "@/shared/lib/money";
import { Button, Field, StatusMessage, TextInput } from "@/shared/ui/form";
import { CheckIcon } from "@/shared/ui/icons";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { findCustomer, giveStamp, redeemReward, undoStamp } from "../actions/desk-actions";
import { formatCode, parseCode, type CounterCustomer, type GivenStamp, type Reward } from "../domain";
import { LoyaltyCard } from "./loyalty-card";
import { RewardTicket } from "./reward-ticket";
import { Scanner } from "./scanner";

/** Lo que tarda en verse cortado un vale. */
const CUT_MS = 1100;

type Found = CounterCustomer & { code: string };
interface LastStamp extends GivenStamp {
  customer: string;
}

/** Mostrador: leer el código, entregar premios y poner el sello. Al terminar queda listo para el siguiente. */
export function StampCounter({ cafeId, today }: { cafeId: string; today: string }) {
  const [customer, setCustomer] = useState<Found | null>(null);
  const [last, setLast] = useState<LastStamp | null>(null);
  const lookup = useActionFeedback<Found>();
  const [typed, setTyped] = useState("");
  const [lastCode, setLastCode] = useState<string | null>(null);
  /** Cambia para volver a encender la cámara tras un código que no sirvió. */
  const [attempt, setAttempt] = useState(0);

  function find(code: string) {
    setLastCode(parseCode(code));
    lookup.run(async () => {
      const result = await findCustomer(cafeId, code);
      if (!result.ok) setAttempt((a) => a + 1);
      return result;
    }, (found) => {
      setTyped("");
      setLast(null);
      setCustomer(found);
    });
  }

  if (customer) {
    return (
      <Customer
        cafeId={cafeId}
        customer={customer}
        today={today}
        onChange={setCustomer}
        onClose={(stamp) => {
          setCustomer(null);
          lookup.reset();
          if (stamp) setLast({ ...stamp, customer: customer.name });
        }}
      />
    );
  }

  return (
    <>
      {last ? <LastStampNotice key={last.visitId} last={last} /> : null}
      <Scanner key={attempt} onCode={find} skip={lastCode} />
      {lookup.pending ? <p role="status">Buscando al cliente...</p> : null}
      {lookup.result && !lookup.result.ok && !lookup.pending ? <StatusMessage ok={false}>{lookup.result.error}</StatusMessage> : null}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          find(typed);
        }}
        className="rounded-3xl bg-card p-5 shadow-soft"
      >
        <Field label="¿No lee la cámara? Escríbelo" htmlFor="customer-code">
          <div className="flex gap-2">
            <TextInput
              id="customer-code"
              value={typed}
              onChange={(e) => setTyped(e.target.value.toUpperCase())}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={8}
              placeholder={formatCode("ABC234")}
              className="min-w-0 flex-1 text-xl font-extrabold tracking-widest"
            />
            <Button type="submit" disabled={lookup.pending || typed.trim() === ""}>
              Buscar
            </Button>
          </div>
        </Field>
      </form>
    </>
  );
}

function LastStampNotice({ last }: { last: LastStamp }) {
  const { pending, result, run } = useActionFeedback();
  const undone = result?.ok === true;
  return (
    <section role="status" className="flex flex-col gap-2 rounded-3xl bg-leaf p-4">
      <div className="flex items-center gap-3">
        <CheckIcon className="shrink-0" />
        <p className="flex-1">
          {undone ? (
            `Se quitó el sello de ${last.customer}.`
          ) : (
            <>
              <strong>{last.times === 2 ? "Doble sello" : "Sello"} para {last.customer}.</strong> Lleva {last.stamps} de {last.goal}
              {last.stamps === last.goal ? " y ya ganó su premio" : ""}.
            </>
          )}
        </p>
        {undone ? null : (
          <Button variant="ghost" disabled={pending} onClick={() => run(() => undoStamp(last.visitId))}>
            Deshacer
          </Button>
        )}
      </div>
      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
    </section>
  );
}

function Customer({
  cafeId,
  customer,
  today,
  onChange,
  onClose,
}: {
  cafeId: string;
  customer: Found;
  today: string;
  onChange: (customer: Found) => void;
  onClose: (stamp?: GivenStamp) => void;
}) {
  const { card, name, code } = customer;
  const stamp = useActionFeedback<GivenStamp>();
  const reward = card.rewards[0];
  const full = customer.visitsToday >= customer.dailyMax;
  const facts = [
    ["Lleva", `${card.stamps} de ${card.goal} sellos`],
    ["Sellos de hoy", customer.visitsToday === 0 ? "Ninguno todavía" : `${customer.visitsToday} de ${customer.dailyMax}`],
    ...(card.minPurchase !== null ? [["Compra mínima", formatMxn(card.minPurchase)]] : []),
  ];

  return (
    <>
      <h2 className="font-serif text-2xl font-semibold">{name}</h2>
      {reward ? (
        <RewardToGive
          key={reward.id}
          reward={reward}
          onGive={() => redeemReward(cafeId, code, reward.id)}
          onGiven={() => onChange({ ...customer, card: { ...card, rewards: card.rewards.slice(1) } })}
        />
      ) : null}
      <LoyaltyCard
        card={card}
        note={card.lastStampAt ? `Última visita: ${formatRelativeDays(card.lastStampAt, today, APP_TIME_ZONE)}` : "Es su primera visita con tarjeta"}
      />
      <dl className="flex flex-col gap-2 rounded-3xl bg-card p-5 shadow-soft">
        {facts.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt>{label}</dt>
            <dd className="text-right font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>
      {stamp.result && !stamp.result.ok ? <StatusMessage ok={false}>{stamp.result.error}</StatusMessage> : null}
      {!card.isOpen ? <p>La tarjeta está en pausa: puedes entregar premios, pero no poner sellos.</p> : null}
      {full ? <p>Ya tiene los sellos de hoy.</p> : null}
      <Button
        disabled={stamp.pending || full || !card.isOpen}
        onClick={() => stamp.run(() => giveStamp(cafeId, code), (given) => onClose(given))}
        className="flex min-h-16 items-center justify-center gap-2 text-lg font-extrabold"
      >
        <CheckIcon />
        {stamp.pending ? "Poniendo sello..." : "Poner sello"}
      </Button>
      <Button variant="secondary" disabled={stamp.pending} onClick={() => onClose()}>
        {reward ? "Terminar sin sello" : "Cancelar"}
      </Button>
      <p className="text-center text-sm text-forest">Si te equivocas, puedes deshacerlo durante 10 minutos.</p>
    </>
  );
}

function RewardToGive({
  reward,
  onGive,
  onGiven,
}: {
  reward: Reward;
  onGive: () => ReturnType<typeof redeemReward>;
  onGiven: () => void;
}) {
  const { pending, result, run } = useActionFeedback();
  const [cut, setCut] = useState(false);

  // Se deja ver el corte antes de quitar el vale; si ya se cerró al cliente, no se vuelve a abrir.
  const given = useEffectEvent(onGiven);
  useEffect(() => {
    if (!cut) return;
    const done = setTimeout(given, CUT_MS);
    return () => clearTimeout(done);
  }, [cut]);

  return (
    <>
      <RewardTicket
        title="Tiene un premio por entregar"
        label={reward.label}
        detail={reward.expiresAt ? `Vence el ${formatExpiry(reward.expiresAt)}` : "No vence"}
        cut={cut}
        stub={
          <button type="button" disabled={pending || cut} onClick={() => run(onGive, () => setCut(true))} className="size-full min-h-24 rounded-r-xl px-3 disabled:opacity-60">
            {pending ? "Cortando..." : "Cortar al entregar"}
          </button>
        }
      />
      {result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
    </>
  );
}

const formatExpiry = (instant: string) => formatShortDate(toLocalInputValue(new Date(instant), APP_TIME_ZONE).slice(0, 10));
