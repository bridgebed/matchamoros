import Link from "next/link";
import { Card, PageShell } from "@/shared/ui/page-shell";

export default function HomePage() {
  return (
    <PageShell title="Café local, con calma">
      <p className="text-lg text-coffee">
        Encuentra cafeterías cerca de ti en Matamoros y lleva un diario de lo que pruebas.
      </p>
      <Card>
        <h2 className="font-serif text-xl">Directorio</h2>
        <p className="mt-1 text-coffee">Mapa, filtros y “Voy a tener suerte”. Muy pronto.</p>
        <Link href="/directorio" className="mt-3 inline-block font-semibold text-matcha underline">
          Ver directorio
        </Link>
      </Card>
      <Card>
        <h2 className="font-serif text-xl">Mi diario de café</h2>
        <p className="mt-1 text-coffee">Visitas, catas y notas. Solo con sesión iniciada.</p>
        <Link href="/diario" className="mt-3 inline-block font-semibold text-matcha underline">
          Abrir diario
        </Link>
      </Card>
    </PageShell>
  );
}
