import Link from "next/link";
import type { ReactNode } from "react";
import { Greeting } from "@/shared/ui/greeting";
import { BookIcon, PinIcon } from "@/shared/ui/icons";
import { PageShell } from "@/shared/ui/page-shell";

export default function HomePage() {
  return (
    <PageShell title="Café local, con calma" eyebrow={<Greeting />}>
      <p className="text-lg text-forest">
        Encuentra cafeterías cerca de ti en Matamoros y lleva un diario de lo que pruebas.
      </p>
      <HomeCard href="/directorio" icon={<PinIcon size={26} />} tint="bg-leaf" title="Directorio">
        Mapa, filtros y “Voy a tener suerte”.
      </HomeCard>
      <HomeCard href="/diario" icon={<BookIcon size={26} />} tint="bg-[#f1d9cc]" title="Mi diario de café">
        Visitas, catas y notas. Solo con sesión iniciada.
      </HomeCard>
    </PageShell>
  );
}

function HomeCard({ href, icon, tint, title, children }: { href: string; icon: ReactNode; tint: string; title: string; children: ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-4 rounded-3xl bg-card p-4 shadow-soft transition active:scale-[0.99]">
      <span aria-hidden className={`flex size-16 shrink-0 items-center justify-center rounded-2xl text-ink ${tint}`}>
        {icon}
      </span>
      <span className="flex flex-col">
        <span className="font-serif text-xl font-semibold">{title}</span>
        <span className="text-forest">{children}</span>
      </span>
    </Link>
  );
}
