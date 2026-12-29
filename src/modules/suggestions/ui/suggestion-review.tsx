"use client";

import type { ReactNode } from "react";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { formatRelativeDays } from "@/shared/lib/datetime";
import { AppLink } from "@/shared/ui/app-link";
import { Button, StatusMessage } from "@/shared/ui/form";
import { ChevronIcon } from "@/shared/ui/icons";
import { Card, Section } from "@/shared/ui/page-shell";
import { ShowMoreList } from "@/shared/ui/show-more-list";
import { useNotify } from "@/shared/ui/toast";
import { useActionFeedback } from "@/shared/ui/use-action-feedback";
import { reviewSuggestions } from "../actions/suggestion-actions";
import type { SuggestionKind } from "../data/suggestion-repository";
import { createHref, type SuggestedCafe } from "../domain/new-cafe";
import { editHref, groupByCafe, topicOf, type Suggestion, type SuggestionOutcome } from "../domain/suggestion";

/** Todo lo que falta revisar: cafeterías nuevas y cambios juntos por cafetería. `today` es la fecha local. */
export function SuggestionReview({ cafes, changes, today }: { cafes: SuggestedCafe[]; changes: Suggestion[]; today: string }) {
  if (cafes.length + changes.length === 0) return <Card>No hay sugerencias por revisar.</Card>;
  return (
    <>
      {cafes.length > 0 ? (
        <Section title={`Cafeterías nuevas (${cafes.length})`}>
          <ShowMoreList step={10} items={cafes.map((cafe) => ({ key: cafe.id, node: <NewCafeCard cafe={cafe} today={today} /> }))} />
          <DismissAll kind="cafe" ids={cafes.map((c) => c.id)} question={`¿Descartar las ${cafes.length} cafeterías sugeridas?`} />
        </Section>
      ) : null}
      {changes.length > 0 ? (
        <Section title={`Cambios en las fichas (${changes.length})`}>
          <ShowMoreList
            step={10}
            items={groupByCafe(changes).map(({ cafeId, cafeName, items }) => ({
              key: cafeId,
              node: <CafeChanges name={cafeName} items={items} today={today} />,
            }))}
          />
        </Section>
      ) : null}
    </>
  );
}

function NewCafeCard({ cafe, today }: { cafe: SuggestedCafe; today: string }) {
  return (
    <Card>
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="min-w-0 font-serif text-lg font-semibold wrap-anywhere">{cafe.name}</h3>
          <Received at={cafe.createdAt} today={today} />
        </div>
        <p className="wrap-anywhere">{cafe.area}</p>
        {cafe.instagram ? (
          <a
            href={`https://instagram.com/${cafe.instagram}`}
            target="_blank"
            rel="noreferrer"
            className="-my-2 inline-flex min-h-11 items-center self-start font-bold text-forest underline"
          >
            @{cafe.instagram}
          </a>
        ) : null}
        <FixLink href={createHref(cafe)}>Dar de alta</FixLink>
        <Verdict kind="cafe" id={cafe.id} />
      </div>
    </Card>
  );
}

function CafeChanges({ name, items, today }: { name: string; items: Suggestion[]; today: string }) {
  return (
    <Card>
      <h3 className="font-serif text-lg font-semibold">{name}</h3>
      <ul className="divide-y divide-latte">
        {items.map((s) => (
          <li key={s.id} className="py-4 last:pb-0">
            <Change suggestion={s} today={today} />
          </li>
        ))}
      </ul>
      <DismissAll kind="change" ids={items.map((s) => s.id)} question={`¿Descartar las ${items.length} sugerencias de ${name}?`} />
    </Card>
  );
}

function Change({ suggestion, today }: { suggestion: Suggestion; today: string }) {
  const topic = topicOf(suggestion.topic);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${topic.key === "closed" ? "bg-promo text-clay-deep" : "bg-leaf"}`}>
          {topic.label}
        </span>
        <Received at={suggestion.createdAt} today={today} />
      </div>
      {suggestion.message ? <p className="whitespace-pre-line leading-relaxed wrap-anywhere">{suggestion.message}</p> : null}
      <FixLink href={editHref(suggestion)}>{topic.edit}</FixLink>
      <Verdict kind="change" id={suggestion.id} />
    </div>
  );
}

const Received = ({ at, today }: { at: string; today: string }) => (
  <span className="shrink-0 text-sm text-forest first-letter:uppercase">{formatRelativeDays(at, today, APP_TIME_ZONE)}</span>
);

/** Lleva a donde se atiende la sugerencia. */
const FixLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <AppLink href={href} className="flex min-h-12 items-center justify-between rounded-2xl bg-cream px-4 font-extrabold text-forest">
    {children}
    <ChevronIcon size={18} />
  </AppLink>
);

function useReview(kind: SuggestionKind) {
  const { pending, result, run } = useActionFeedback();
  const notify = useNotify();
  return {
    pending,
    error: result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null,
    review: (ids: string[], outcome: SuggestionOutcome, message: string) =>
      run(() => reviewSuggestions(kind, ids, outcome), () => notify(message)),
  };
}

function Verdict({ kind, id }: { kind: SuggestionKind; id: string }) {
  const { pending, error, review } = useReview(kind);
  return (
    <>
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" disabled={pending} onClick={() => review([id], "dismissed", "Descartada")}>
          Descartar
        </Button>
        <Button className="flex-1" disabled={pending} onClick={() => review([id], "done", "Sugerencia atendida")}>
          Ya quedó
        </Button>
      </div>
      {error}
    </>
  );
}

/** Para quitar varias de un jalón, p. ej. si alguien mandó basura. Con una sola no aparece. */
function DismissAll({ kind, ids, question }: { kind: SuggestionKind; ids: string[]; question: string }) {
  const { pending, error, review } = useReview(kind);
  if (ids.length < 2) return null;
  return (
    <>
      <Button
        variant="ghost"
        className="mt-2 w-full"
        disabled={pending}
        onClick={() => {
          if (window.confirm(question)) review(ids, "dismissed", "Descartadas");
        }}
      >
        Descartar todas
      </Button>
      {error}
    </>
  );
}
