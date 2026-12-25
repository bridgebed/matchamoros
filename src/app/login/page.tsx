import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/modules/auth";
import { safeNextPath } from "@/modules/auth/server";
import { AppLink } from "@/shared/ui/app-link";
import { ContactCard } from "@/shared/ui/contact-card";
import { Card, PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <PageShell title="Entrar al diario">
      <Card>
        <Suspense fallback={<LoginForm />}>
          <LoginWithParams searchParams={searchParams} />
        </Suspense>
      </Card>
      <Card>
        <h2 className="font-serif text-xl font-semibold">¿Aún no tienes acceso?</h2>
        <p className="mt-1 text-forest">Pide tu cuenta para llevar tu propio diario de café.</p>
        <AppLink
          href="/login/solicitar"
          className="mt-3 flex min-h-12 items-center justify-center rounded-2xl border border-forest font-semibold text-forest"
        >
          Solicitar acceso
        </AppLink>
      </Card>
      <ContactCard />
    </PageShell>
  );
}

async function LoginWithParams({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next, error } = await searchParams;
  const nextPath = typeof next === "string" ? safeNextPath(next) : undefined;
  return (
    <>
      {error ? (
        <p className="mb-3 text-red-700">
          No se pudo entrar con ese enlace. Puede que haya expirado o que se abriera en otro navegador. Pide uno nuevo y
          escribe aquí el código del correo.
        </p>
      ) : null}
      <LoginForm next={nextPath} />
    </>
  );
}
