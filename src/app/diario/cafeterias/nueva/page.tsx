import type { Metadata } from "next";
import { CafeForm } from "@/modules/cafes";
import { Card, PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Nueva cafetería" };

export default function NewCafePage() {
  return (
    <PageShell title="Nueva cafetería">
      <Card>
        <CafeForm />
      </Card>
      <p className="text-sm text-forest">Al crearla podrás agregar horarios, atributos, menú y fotos.</p>
    </PageShell>
  );
}
