import type { Metadata } from "next";
import { Suspense } from "react";
import { signOut } from "@/modules/auth";
import { ComingSoon, GoogleButton, MyCards, ProgramList } from "@/modules/loyalty";
import { getLoyaltyRepository, isGoogleEnabled, isLoyaltyOpen, loadLoyaltyPrograms } from "@/modules/loyalty/server";
import { loadOrError } from "@/shared/lib/errors";
import { createClient } from "@/shared/lib/supabase/server";
import { LoadError } from "@/shared/ui/load-error";
import { Card, PageShell } from "@/shared/ui/page-shell";
import { Skeleton } from "@/shared/ui/skeleton";

export const metadata: Metadata = { title: "Tus tarjetas", description: "Tarjetas de cliente frecuente de las cafeterías de Matamoros." };

export default function CardsPage({ searchParams }: PageProps<"/tarjetas">) {
  return (
    <PageShell title="Tus tarjetas" eyebrow="Cliente frecuente">
      <Suspense fallback={<Skeleton className="h-28" />}>
        <Cards searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function Cards({ searchParams }: Pick<PageProps<"/tarjetas">, "searchParams">) {
  if (!(await isLoyaltyOpen())) return <ComingSoon />;
  const [{ google: googleResult }, programs, google] = await Promise.all([searchParams, loadLoyaltyPrograms(), isGoogleEnabled()]);
  const { data: auth } = await (await createClient()).auth.getClaims();
  const anonymous = auth?.claims.is_anonymous === true;
  const { data: mine, error } = await loadOrError(async () => (auth?.claims ? (await getLoyaltyRepository()).mine() : null));
  if (error !== null) return <LoadError message={error} />;

  const cards = mine?.cards ?? [];
  const others = programs.filter((p) => !cards.some((c) => c.cafeId === p.cafeId));
  return (
    <>
      {googleResult === "existe" ? (
        <Card>
          <p className="font-extrabold">Esa cuenta de Google ya tiene tarjetas guardadas.</p>
          <p className="mb-3 mt-1 text-forest">Entra con ella y juntamos los sellos de las dos.</p>
          <GoogleButton mode="enter" label="Entrar y juntar mis sellos" />
        </Card>
      ) : googleResult === "error" ? (
        <p role="alert" className="text-red-700">
          No se pudo entrar con Google. Intenta de nuevo; tus sellos siguen aquí.
        </p>
      ) : null}

      {cards.length > 0 ? <MyCards cards={cards} /> : null}
      {cards.length > 0 && anonymous && google && googleResult !== "existe" ? (
        <section className="flex flex-col gap-3 rounded-3xl bg-leaf p-4">
          <p>
            <strong>Guárdalas con Google</strong> para no perderlas si cambias de celular.
          </p>
          <GoogleButton mode="save" label="Guardar con Google" />
        </section>
      ) : null}

      {others.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="font-serif text-xl font-semibold">{cards.length > 0 ? "Saca otra tarjeta" : "Junta sellos y gana premios"}</h2>
          <ProgramList programs={others} />
        </section>
      ) : null}
      {cards.length === 0 && others.length === 0 ? (
        <Card>
          <p className="font-serif text-xl">Pronto habrá tarjetas aquí.</p>
          <p className="mt-1 text-forest">Cuando una cafetería tenga su tarjeta de cliente frecuente, la vas a encontrar en esta pantalla.</p>
        </Card>
      ) : null}

      {!auth?.claims && google ? <GoogleButton mode="enter" label="Ya tenía tarjetas: entrar con Google" /> : null}
      {auth?.claims && !anonymous && cards.length > 0 ? (
        <form action={signOut} className="text-center">
          <button type="submit" className="min-h-11 px-4 font-bold text-forest underline">
            Cerrar sesión
          </button>
        </form>
      ) : null}
    </>
  );
}
