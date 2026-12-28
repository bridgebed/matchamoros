import type { ReactNode } from "react";

/** Vale de un premio, con talón perforado. `cut` lo corta y le pone `cutLabel` en lugar del título. */
export function RewardTicket({
  title,
  label,
  detail,
  stub,
  cut = false,
  cutLabel = "Entregado",
}: {
  title: string;
  label: string;
  detail: string;
  stub: ReactNode;
  cut?: boolean;
  cutLabel?: string;
}) {
  return (
    // Recorta en la orilla de la pantalla: el talón cortado sale de ella y, aunque ya no se ve, dejaría la página más ancha.
    <section className="-mx-5 grid grid-cols-[1fr_6.25rem] overflow-x-clip px-5 text-clay-ink drop-shadow-[0_6px_10px_rgb(47_69_53/0.22)] motion-safe:animate-drop-in">
      <div className="cartulina boleto-izq relative flex flex-col gap-1 rounded-l-xl bg-clay py-5 pl-5 pr-6">
        <p className={`text-sm font-bold ${cut ? "invisible" : ""}`}>{title}</p>
        <h2 className="font-serif text-2xl font-semibold leading-tight">{label}</h2>
        <p className="text-sm font-semibold">{detail}</p>
        {cut ? (
          <span role="status" className="absolute right-4 top-3.5 -rotate-6 rounded-lg border-2 border-bean bg-clay px-2 font-extrabold text-bean motion-safe:animate-stamp">
            {cutLabel}
          </span>
        ) : null}
      </div>
      <div
        data-stub
        className={`cartulina boleto-der relative grid origin-bottom-left place-items-center rounded-r-xl bg-clay text-center text-sm font-extrabold leading-tight transition-[translate,rotate,opacity] duration-500 ease-glide motion-reduce:transition-none ${
          cut ? "translate-x-7 translate-y-6 rotate-17 opacity-0" : ""
        }`}
      >
        {stub}
      </div>
    </section>
  );
}
