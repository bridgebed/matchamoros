import { CONTACT_INSTAGRAM } from "@/shared/lib/config";
import { InstagramIcon } from "./icons";

/** Invitación a escribir: para curiosos y para cafeterías que quieren aparecer. */
export function ContactCard() {
  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-leaf p-5 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <h2 className="font-serif text-xl font-semibold">¿Te interesa conocer más o eres una cafetería?</h2>
        <p className="mt-1 text-forest">Contáctame por Instagram.</p>
      </div>
      <a
        href={`https://instagram.com/${CONTACT_INSTAGRAM}`}
        target="_blank"
        rel="noreferrer"
        className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-forest px-5 font-extrabold text-paper"
      >
        <InstagramIcon size={20} />@{CONTACT_INSTAGRAM}
      </a>
    </section>
  );
}
