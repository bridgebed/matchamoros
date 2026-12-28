import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { GoogleButton, JoinForm, LoyaltyCard, RewardTicket } from "@/modules/loyalty";
import { describeProgram, programTerms, visits, type CustomerCard } from "@/modules/loyalty/domain";
import { getLoyaltyRepository, isGoogleEnabled, isLoyaltyOpen, loadLoyaltyPrograms } from "@/modules/loyalty/server";
import { APP_TIME_ZONE } from "@/shared/lib/config";
import { formatShortDate, toLocalInputValue } from "@/shared/lib/datetime";
import { loadOrError } from "@/shared/lib/errors";
import { createClient } from "@/shared/lib/supabase/server";
import { AppLink } from "@/shared/ui/app-link";
import { QrIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { Card, PageShell } from "@/shared/ui/page-shell";
import { NotifyFromUrl, ToastProvider } from "@/shared/ui/toast";
import { Skeleton } from "@/shared/ui/skeleton";

const BACK = { href: "/tarjetas", label: "Tarjetas" };

export async function generateMetadata({ params }: PageProps<"/tarjetas/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const program = (await loadLoyaltyPrograms()).find((p) => p.slug === slug);
  return program ? { title: `Tarjeta de ${program.name}`, description: describeProgram(program) } : { title: "Tarjeta" };
}

export default function CardPage({ params }: PageProps<"/tarjetas/[slug]">) {
  return (
    <ToastProvider>
      <NotifyFromUrl param="nueva" message="Ya tienes tu tarjeta" />
      <NotifyFromUrl param="sello" message="¡Listo! Tu tarjeta está al día" />
      <Suspense
        fallback={
          <PageShell title="Tu tarjeta" back={BACK}>
            <Skeleton className="h-64" />
          </PageShell>
        }
      >
        <CustomerCardScreen params={params} />
      </Suspense>
    </ToastProvider>
  );
}

async function CustomerCardScreen({ params }: Pick<PageProps<"/tarjetas/[slug]">, "params">) {
  if (!(await isLoyaltyOpen())) redirect(BACK.href);
  const { slug } = await params;
  const [programs, google] = await Promise.all([loadLoyaltyPrograms(), isGoogleEnabled()]);
  const { data: auth } = await (await createClient()).auth.getClaims();
  const { data: mine, error } = await loadOrError(async () => (auth?.claims ? (await getLoyaltyRepository()).mine() : null));
  if (error !== null) {
    return (
      <PageShell title="Tu tarjeta" back={BACK}>
        <LoadError message={error} />
      </PageShell>
    );
  }

  const card = mine?.cards.find((c) => c.slug === slug);
  if (card) return <OwnCard card={card} owner={mine?.name ?? ""} canSave={google && auth?.claims.is_anonymous === true} />;

  const program = programs.find((p) => p.slug === slug);
  if (!program) {
    return (
      <PageShell title="Sin tarjeta por ahora" back={BACK}>
        <Card>
          <p>Esta cafetería no tiene tarjeta de cliente frecuente en este momento.</p>
          <AppLink href={`/c/${slug}`} className="mt-3 inline-block font-bold text-forest underline">
            Ver la cafetería
          </AppLink>
        </Card>
      </PageShell>
    );
  }
  return (
    <PageShell title={`Tu tarjeta de ${program.name}`} back={BACK}>
      <p className="-mt-3 text-lg">{describeProgram(program)}</p>
      <LoyaltyCard card={{ ...program, stamps: 0 }} />
      <Terms terms={programTerms(program)} />
      <JoinForm cafeId={program.cafeId} slug={program.slug} initialName={mine?.name ?? ""} />
      {!auth?.claims && google ? <GoogleButton mode="enter" label="Ya tenía tarjeta: entrar con Google" /> : null}
    </PageShell>
  );
}

function OwnCard({ card, owner, canSave }: { card: CustomerCard; owner: string; canSave: boolean }) {
  const left = (n: number) => `${n === 1 ? "Falta" : "Faltan"} ${n}`;
  const goals = [
    ...(card.midAt !== null && card.midReward ? [{ at: card.midAt, label: card.midReward }] : []),
    { at: card.goal, label: card.reward },
  ];
  return (
    <PageShell title={card.name} eyebrow="Tu tarjeta" back={BACK}>
      {card.rewards.map((reward) => (
        <RewardTicket
          key={reward.id}
          title="Te ganaste"
          label={reward.label}
          detail="Enseña tu código cuando lo quieras pedir."
          stub={<p className="px-3">{reward.expiresAt ? `Vence el ${formatShortDate(toLocalInputValue(new Date(reward.expiresAt), APP_TIME_ZONE).slice(0, 10))}` : "No vence"}</p>}
        />
      ))}
      <LoyaltyCard card={card} back={{ cafeId: card.cafeId, owner, prizes: goals, terms: programTerms(card) }} />
      <p className="-mt-1 text-center text-sm text-forest">Tócala para voltearla.</p>
      {card.isOpen || card.rewards.length > 0 ? (
        <AppLink
          href={`/tarjetas/${card.slug}/codigo`}
          className="flex min-h-14 items-center justify-center gap-2.5 rounded-2xl bg-forest text-lg font-extrabold text-paper"
        >
          <QrIcon />
          Mostrar mi código
        </AppLink>
      ) : null}
      {card.isOpen ? (
        <Card>
          <h2 className="font-serif text-xl font-semibold">Te faltan {visits(card.goal - card.stamps)}</h2>
          <dl className="mt-2 flex flex-col gap-2">
            {goals.map((g) => (
              <div key={g.at} className="flex justify-between gap-3">
                <dt>
                  A la {g.at}.ª: {g.label}
                </dt>
                <dd className="shrink-0 font-extrabold">{card.stamps >= g.at ? "Ganado" : left(g.at - card.stamps)}</dd>
              </div>
            ))}
          </dl>
        </Card>
      ) : (
        <p>La cafetería puso su tarjeta en pausa. Tus sellos se conservan{card.rewards.length > 0 ? " y tus premios siguen valiendo" : ""}.</p>
      )}
      <Terms terms={programTerms(card)} />
      {canSave ? (
        <section className="flex flex-col gap-3 rounded-3xl bg-leaf p-4">
          <p>
            <strong>Guárdala con Google</strong> para no perderla si cambias de celular.
          </p>
          <GoogleButton mode="save" label="Guardar con Google" />
        </section>
      ) : null}
      <AppLink href={`/c/${card.slug}`} className="self-center py-2 font-bold text-forest underline">
        Ver la cafetería
      </AppLink>
    </PageShell>
  );
}

const Terms = ({ terms }: { terms: string[] }) => (terms.length > 0 ? <p className="text-center text-sm text-forest">{terms.join(" · ")}</p> : null);
