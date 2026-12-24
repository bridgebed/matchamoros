import { Suspense } from "react";
import { AccessGuard } from "@/modules/users/server";

/** El catálogo solo lo edita un administrador. */
export default function CatalogLayout({ children }: LayoutProps<"/diario/cafeterias">) {
  return (
    <>
      <Suspense fallback={null}>
        <AccessGuard allow={["admin"]} />
      </Suspense>
      {children}
    </>
  );
}
