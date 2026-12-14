import type { Metadata } from "next";
import { Card, PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Directorio" };

export default function DirectoryPage() {
  return (
    <PageShell title="Directorio">
      <Card>
        <p className="text-coffee">
          Aquí vivirá el mapa con las cafeterías cercanas, los filtros y “Voy a tener suerte” (Fase 3).
        </p>
      </Card>
    </PageShell>
  );
}
