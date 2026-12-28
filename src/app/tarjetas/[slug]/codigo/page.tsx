import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MyCode } from "@/modules/loyalty";
import { isLoyaltyOpen } from "@/modules/loyalty/server";
import { PageShell } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Tu código" };

export default function CodePage({ params }: PageProps<"/tarjetas/[slug]/codigo">) {
  return (
    <Suspense fallback={<PageShell title="Tu código">{null}</PageShell>}>
      <Code params={params} />
    </Suspense>
  );
}

async function Code({ params }: Pick<PageProps<"/tarjetas/[slug]/codigo">, "params">) {
  if (!(await isLoyaltyOpen())) redirect("/tarjetas");
  const { slug } = await params;
  return (
    <PageShell title="Tu código" back={{ href: `/tarjetas/${slug}`, label: "Tu tarjeta" }}>
      <MyCode slug={slug} />
    </PageShell>
  );
}
