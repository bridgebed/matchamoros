import type { Metadata } from "next";
import Link from "next/link";
import { PasswordForm, signOut } from "@/modules/auth";
import { Card, PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Mi cuenta" };

export default function AccountPage() {
  return (
    <PageShell title="Mi cuenta">
      <Link href="/diario" className="text-coffee underline">
        ← Mi diario
      </Link>
      <Card>
        <h2 className="mb-3 font-serif text-xl">Contraseña</h2>
        <PasswordForm />
      </Card>
      <form action={signOut}>
        <button type="submit" className="min-h-12 w-full rounded-xl border border-coffee font-semibold text-coffee">
          Cerrar sesión
        </button>
      </form>
    </PageShell>
  );
}
