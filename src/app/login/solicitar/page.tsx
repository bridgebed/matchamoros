import type { Metadata } from "next";
import { AccessRequestForm } from "@/modules/auth";
import { ContactCard } from "@/shared/ui/contact-card";
import { Card, PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Solicitar acceso" };

export default function RequestAccessPage() {
  return (
    <PageShell title="Solicitar acceso" eyebrow="Diario de café" back={{ href: "/login", label: "Entrar" }}>
      <p className="-mt-2 text-forest">
        Lleva tu propio diario: las cafeterías que visitas, lo que pediste, tus calificaciones y fotos. Reviso cada solicitud antes de dar
        acceso.
      </p>
      <Card>
        <AccessRequestForm />
      </Card>
      <ContactCard />
    </PageShell>
  );
}
