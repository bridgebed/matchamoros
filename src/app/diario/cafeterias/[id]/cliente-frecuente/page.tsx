import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { CounterSign, DeskSummary, LoyaltyCard, ProgramEditor } from "@/modules/loyalty";
import { getLoyaltyRepository, isLoyaltyOpen } from "@/modules/loyalty/server";
import { JOURNAL_HOME } from "@/shared/lib/config";
import { loadOrError } from "@/shared/lib/errors";
import { AppLink } from "@/shared/ui/app-link";
import { ContactCard } from "@/shared/ui/contact-card";
import { QrIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { Card, PageShell } from "@/shared/ui/page-shell";
import { SheetRow } from "@/shared/ui/sheet-row";
import { ToastProvider } from "@/shared/ui/toast";

export const metadata: Metadata = { title: "Cliente frecuente" };

export default function LoyaltyDeskPage({ params }: PageProps<"/diario/cafeterias/[id]/cliente-frecuente">) {
  return (
    <ToastProvider>
      <Suspense fallback={<PageShell title="Cliente frecuente">{null}</PageShell>}>
        <Desk params={params} />
      </Suspense>
    </ToastProvider>
  );
}

/** La abren el administrador y los encargados de la cafetería; lo decide la base. */
async function Desk({ params }: Pick<PageProps<"/diario/cafeterias/[id]/cliente-frecuente">, "params">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data: desk, error } = await loadOrError(async () => (await getLoyaltyRepository()).desk(id));
  const back = { href: `/diario/cafeterias/${id}`, label: "Ficha" };
  if (error !== null) {
    return (
      <PageShell title="Cliente frecuente" back={back}>
        <LoadError message={error} />
      </PageShell>
    );
  }

  if (!desk) redirect(JOURNAL_HOME);

  const { program, cafe } = desk;
  const open = await isLoyaltyOpen();
  const editor = <ProgramEditor cafeId={id} cafeName={cafe.name} program={program} campaigns={desk.campaigns} />;
  return (
    <PageShell title="Cliente frecuente" eyebrow={cafe.name} back={back}>
      {open ? null : (
        <Card>
          <p className="font-extrabold">Las tarjetas abren muy pronto.</p>
          <p className="mt-1 text-forest">
            {desk.allowed ? "Deja lista la tuya desde ahora. " : ""}Los sellos y el letrero para la barra aparecen aquí cuando abran.
          </p>
        </Card>
      )}
      {desk.allowed ? null : (
        <>
          <Card>
            <p className="font-extrabold">La tarjeta de cliente frecuente no está incluida en el nivel de esta cafetería.</p>
            <p className="mt-1 text-forest">
              {program ? "Está en pausa: los clientes conservan sus sellos y puedes seguir entregando sus premios." : "Está disponible desde el nivel Plus."}
            </p>
          </Card>
          <ContactCard />
        </>
      )}
      {program ? (
        <>
          {open ? (
            <AppLink
              href={`/diario/cafeterias/${id}/cliente-frecuente/sellar`}
              className="flex min-h-14 items-center justify-center gap-2.5 rounded-2xl bg-forest text-lg font-extrabold text-paper"
            >
              <QrIcon />
              {desk.allowed ? "Dar un sello" : "Entregar un premio"}
            </AppLink>
          ) : null}
          {desk.allowed && !cafe.isVisible ? <p className="text-clay-deep">Los clientes la verán cuando la cafetería esté publicada en el directorio.</p> : null}
          <DeskSummary desk={desk} />
          {desk.allowed ? (
            <>
              <SheetRow title="Tu tarjeta" summary={program.isActive ? `${program.goal} visitas: ${program.reward}` : "En pausa"}>
                {editor}
              </SheetRow>
              {open ? (
                <SheetRow title="Letrero para la barra" summary="El QR con el que sacan su tarjeta">
                  <CounterSign slug={cafe.slug} cafeName={cafe.name} />
                </SheetRow>
              ) : null}
            </>
          ) : null}
        </>
      ) : desk.allowed ? (
        <>
          <p>Tus clientes juntan un sello en cada visita y ganan el premio que tú decidas. Tú pones los sellos con tu celular.</p>
          <LoyaltyCard card={{ name: cafe.name, color: "forest", stamp: "bean", tagline: "Así se vería", goal: 8, midAt: null, stamps: 3 }} />
          <SheetRow title="Arma tu tarjeta" summary="Diseño, premio y cuántas visitas pides" state="missing" actionLabel="Empezar" sheetTitle="Tu tarjeta">
            {editor}
          </SheetRow>
        </>
      ) : null}
    </PageShell>
  );
}
