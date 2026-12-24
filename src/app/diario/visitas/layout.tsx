import { Suspense } from "react";
import { AccessGuard } from "@/modules/users/server";

/** Registrar visitas requiere una cuenta aprobada. */
export default function VisitsLayout({ children }: LayoutProps<"/diario/visitas">) {
  return (
    <>
      <Suspense fallback={null}>
        <AccessGuard allow={["admin", "member"]} />
      </Suspense>
      {children}
    </>
  );
}
