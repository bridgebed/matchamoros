import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { signOut } from "@/modules/auth";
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
        <p className="mt-2 text-coffee">
          Aquí vas a registrar cafeterías (Fase 1) y visitas con sus catas (Fase 2).
        </p>
      </Card>
      <form action={signOut}>
        <button type="submit" className="min-h-12 w-full rounded-xl border border-coffee font-semibold text-coffee">
          Cerrar sesión
        </button>
      </form>
    </PageShell>
  );
}

async function Greeting() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login?next=/diario");
  return <p className="text-coffee">Hola, {String(data.claims.email ?? "")}.</p>;
}
