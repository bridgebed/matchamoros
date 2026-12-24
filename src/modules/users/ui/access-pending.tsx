import { ContactCard } from "@/shared/ui/contact-card";
import { Card } from "@/shared/ui/page-shell";

/** Lo que ve en el diario quien todavía no tiene acceso, o ya no lo tiene. */
export function AccessPending({ blocked }: { blocked: boolean }) {
  return (
    <>
      <Card>
        <p className="font-serif text-xl font-semibold">{blocked ? "Tu cuenta no tiene acceso al diario" : "Tu solicitud está en revisión"}</p>
        <p className="mt-1 text-forest">
          {blocked
            ? "Si crees que es un error, escríbeme."
            : "En cuanto te dé acceso, aquí vas a encontrar tu diario. Mientras tanto puedes explorar el directorio."}
        </p>
      </Card>
      <ContactCard />
    </>
  );
}
