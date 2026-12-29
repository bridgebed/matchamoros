"use client";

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
import { editHref, groupByCafe, topicOf, type Suggestion, type SuggestionOutcome } from "../domain/suggestion";

/** Sugerencias sin revisar, juntas por cafetería. `today` es la fecha local. */
export function SuggestionReview({ suggestions, today }: { suggestions: Suggestion[]; today: string }) {
  if (suggestions.length === 0) return <Card>No hay sugerencias por revisar.</Card>;
  return (
    <Section title={`Por revisar (${suggestions.length})`}>
      <ShowMoreList
        step={10}
        items={groupByCafe(suggestions).map(({ cafeId, cafeName, items }) => ({
          key: cafeId,
          node: <CafeSuggestions name={cafeName} items={items} today={today} />,
        }))}
      />
    </Section>
  );
}

function useReview() {
  const { pending, result, run } = useActionFeedback();
  const notify = useNotify();
  return {
    pending,
    error: result && !result.ok ? <StatusMessage ok={false}>{result.error}</StatusMessage> : null,
    review: (ids: string[], outcome: SuggestionOutcome, message: string) => run(() => reviewSuggestions(ids, outcome), () => notify(message)),
  };
}

function CafeSuggestions({ name, items, today }: { name: string; items: Suggestion[]; today: string }) {
  const { pending, error, review } = useReview();
  const dismissAll = () => {
    if (window.confirm(`¿Descartar las ${items.length} sugerencias de ${name}?`)) review(items.map((s) => s.id), "dismissed", "Descartadas");
  };
  return (
    <Card>
      <h3 className="font-serif text-lg font-semibold">{name}</h3>
      <ul className="divide-y divide-latte">
        {items.map((s) => (
          <li key={s.id} className="py-4 last:pb-0">
            <SuggestionItem suggestion={s} today={today} />
          </li>
        ))}
      </ul>
      {items.length > 1 ? (
        <Button variant="ghost" className="mt-2 w-full" disabled={pending} onClick={dismissAll}>
          Descartar todas
        </Button>
      ) : null}
      {error}
    </Card>
  );
}

function SuggestionItem({ suggestion, today }: { suggestion: Suggestion; today: string }) {
  const { pending, error, review } = useReview();
  const topic = topicOf(suggestion.topic);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${topic.key === "closed" ? "bg-promo text-clay-deep" : "bg-leaf"}`}>
          {topic.label}
        </span>
        <span className="text-sm text-forest first-letter:uppercase">{formatRelativeDays(suggestion.createdAt, today, APP_TIME_ZONE)}</span>
      </div>
      {suggestion.message ? <p className="whitespace-pre-line leading-relaxed wrap-anywhere">{suggestion.message}</p> : null}
      <AppLink
        href={editHref(suggestion)}
        className="flex min-h-12 items-center justify-between rounded-2xl bg-cream px-4 font-extrabold text-forest"
      >
        {topic.edit}
        <ChevronIcon size={18} />
      </AppLink>
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" disabled={pending} onClick={() => review([suggestion.id], "dismissed", "Descartada")}>
          Descartar
        </Button>
        <Button className="flex-1" disabled={pending} onClick={() => review([suggestion.id], "done", "Sugerencia atendida")}>
          Ya quedó
        </Button>
      </div>
      {error}
    </div>
  );
}
