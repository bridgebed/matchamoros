import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/shared/lib/supabase/server";
import { Card, PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Mi diario" };

export default function JournalPage() {
  return (
    <PageShell title="Mi diario de café">
      <Card>
        <Suspense fallback={<p className="text-coffee">Abriendo tu diario...</p>}>
          <Greeting />
        </Suspense>
        <p className="mt-2 text-coffee">Las visitas y catas llegan en la Fase 2.</p>
      </Card>
      <Link
        href="/diario/cafeterias"
        className="flex min-h-12 items-center justify-center rounded-xl bg-coffee font-semibold text-paper"
      >
        Mis cafeterías
      </Link>
      <Link
        href="/diario/cuenta"
        className="flex min-h-12 items-center justify-center rounded-xl border border-coffee font-semibold text-coffee"
      >
        Mi cuenta
      </Link>
    </PageShell>
  );
}

async function Greeting() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login?next=/diario");
  return <p className="text-coffee">Hola, {String(data.claims.email ?? "")}.</p>;
}
