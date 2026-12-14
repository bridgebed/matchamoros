import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/modules/auth";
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
    </PageShell>
  );
}

async function LoginWithParams({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next, error } = await searchParams;
  const nextPath = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : undefined;
  return (
    <>
      {error ? <p className="mb-3 text-red-700">El enlace expiró o no es válido. Pide otro.</p> : null}
      <LoginForm next={nextPath} />
    </>
  );
}
