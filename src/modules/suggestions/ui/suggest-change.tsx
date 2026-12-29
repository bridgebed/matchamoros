"use client";

import { useId, useState } from "react";
import { CONTACT_INSTAGRAM } from "@/shared/lib/config";
import { Button, Field, StatusMessage, TextArea } from "@/shared/ui/form";
import { CheckIcon, ChevronIcon, InstagramIcon, PencilIcon } from "@/shared/ui/icons";
import { Sheet, SheetFooter } from "@/shared/ui/sheet";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { suggestChange } from "../actions/suggestion-actions";
import { invitation, MAX_SUGGESTION, SUGGESTION_TOPICS, topicOf, type SuggestionReceipt, type SuggestionTopic } from "../domain/suggestion";

/** Botón al final de la ficha pública para avisar que algo falta o está mal. No pide cuenta. */
export function SuggestChange({ cafe, missing }: { cafe: { id: string; name: string }; missing: { hours: boolean; menu: boolean } }) {
  const [open, setOpen] = useState(false);
  const [receipt, setReceipt] = useState<SuggestionReceipt | null>(null);
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setReceipt(null);
          setOpen(true);
        }}
        className="flex min-h-16 items-center gap-3 rounded-3xl bg-leaf p-4 text-left"
      >
        <PencilIcon size={24} className="shrink-0 text-forest" />
        <span className="flex-1">
          <span className="block font-extrabold">¿Falta algo? Sugiere un cambio</span>
          <span className="text-sm text-forest">{invitation(missing)}</span>
        </span>
        <ChevronIcon size={18} className="shrink-0 text-forest" />
      </button>
      <Sheet
        open={open}
        title={receipt === "received" ? "¡Gracias!" : "Sugiere un cambio"}
        eyebrow={<p className="text-sm font-bold text-forest">{cafe.name}</p>}
        onClose={close}
      >
        {receipt === "received" ? <Received onClose={close} /> : receipt === "full" ? <Full /> : <SuggestionForm cafeId={cafe.id} onSent={setReceipt} />}
      </Sheet>
    </>
  );
}

function SuggestionForm({ cafeId, onSent }: { cafeId: string; onSent: (receipt: SuggestionReceipt) => void }) {
  const id = useId();
  const [topic, setTopic] = useState<SuggestionTopic | "">("");
  const [message, setMessage] = useState("");
  const { pending, result, run } = useActionFeedback<SuggestionReceipt>();
  const errors = result && !result.ok ? result.fieldErrors : undefined;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        // Sin tema, el servidor responde qué falta elegir.
        run(() => suggestChange(cafeId, { topic: topic as SuggestionTopic, message }), onSent);
      }}
    >
      <fieldset aria-describedby={errors?.topic ? `${id}-tema` : undefined}>
        <legend className="mb-2 font-semibold">¿Qué falta o está mal?</legend>
        <div className="grid grid-cols-2 gap-2">
          {SUGGESTION_TOPICS.map((t) => (
            <label
              key={t.key}
              className={`flex min-h-12 cursor-pointer items-center justify-center rounded-2xl px-3 text-center font-extrabold leading-tight transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest ${
                topic === t.key ? "bg-forest text-paper" : "bg-card text-ink shadow-soft"
              }`}
            >
              <input type="radio" name={id} value={t.key} checked={topic === t.key} onChange={() => setTopic(t.key)} className="sr-only" />
              {t.label}
            </label>
          ))}
        </div>
        {errors?.topic ? (
          <p id={`${id}-tema`} role="alert" className="mt-1 text-sm text-red-700">
            {errors.topic[0]}
          </p>
        ) : null}
      </fieldset>
      <Field
        label={topic === "closed" ? "¿Sabes algo más? (opcional)" : "Cuéntanos"}
        htmlFor={`${id}-texto`}
        hint="Es anónimo. No escribas tus datos personales."
        errors={errors?.message}
      >
        <TextArea
          id={`${id}-texto`}
          rows={4}
          maxLength={MAX_SUGGESTION}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={topic ? `Por ejemplo: ${topicOf(topic).example}` : undefined}
        />
      </Field>
      {result && !result.ok && !errors ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null}
      <SheetFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Enviando..." : "Enviar"}
        </Button>
      </SheetFooter>
    </form>
  );
}

function Received({ onClose }: { onClose: () => void }) {
  return (
    <>
      <p role="status" className="flex items-start gap-3 rounded-3xl bg-leaf p-4">
        <CheckIcon className="shrink-0 text-forest" />
        Recibimos tu sugerencia. La revisamos antes de cambiar la ficha.
      </p>
      <Button onClick={onClose}>Listo</Button>
    </>
  );
}

function Full() {
  return (
    <>
      <p role="status" className="rounded-3xl bg-cream p-4">
        Por ahora no podemos recibir más sugerencias aquí. Mándanos la tuya por Instagram.
      </p>
      <a
        href={`https://instagram.com/${CONTACT_INSTAGRAM}`}
        target="_blank"
        rel="noreferrer"
        className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-forest px-4 font-semibold text-paper"
      >
        <InstagramIcon size={20} />
        Escribir por Instagram
      </a>
    </>
  );
}
