import type { Metadata } from "next";
import { PasswordForm, signOut } from "@/modules/auth";
import { Card, PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Mi cuenta" };

export default function AccountPage() {
  return (
    <PageShell title="Mi cuenta" back={{ href: "/diario", label: "Mi diario" }}>
      <Card>
        <h2 className="mb-3 font-serif text-xl">Contraseña</h2>
        <PasswordForm />
      </Card>
      <form action={signOut}>
        <button type="submit" className="min-h-12 w-full rounded-2xl border border-forest font-semibold text-forest">
          Cerrar sesión
        </button>
      </form>
    </PageShell>
  );
}
