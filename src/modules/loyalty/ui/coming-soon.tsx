"use client";

import { useState } from "react";
import { APP_NAME } from "@/shared/lib/config";
import { AppLink } from "@/shared/ui/app-link";
import { COLOR_STYLES, RubberStamp } from "./card-art";
import { LoyaltyCard } from "./loyalty-card";
import { TearTicket } from "./tear-ticket";

/** Lo que dice el sello según cuántos lleva puestos; al último le toca el vale. */
const WHISPERS = [
  "¿Y ese sello? Ándale, nadie está viendo.",
  "Uno. Yo no vi nada.",
  "Dos. Ya le agarraste el modo.",
  "Tres. Vas a la mitad.",
  "Cuatro. Ya huele a café.",
  "¡Uno más y la llenas!",
  "¡La llenaste! Pasa el dedo por la línea del vale.",
];
const REDEEMED = "Canjeado. ¿Otro? Toca el sello.";
const GOAL = WHISPERS.length - 1;

/** Anuncio mientras las tarjetas no abren, con una de muestra que sí se voltea y se sella. No guarda nada en la base. */
export function ComingSoon() {
  const [stamps, setStamps] = useState(0);
  const [torn, setTorn] = useState(false);
  const full = stamps === GOAL;

  function press() {
    setTorn(false);
    setStamps(full ? 0 : stamps + 1);
  }

  return (
    <>
      <section>
        <p className="inline-block -rotate-2 rounded-lg border-2 border-clay-deep px-2.5 py-0.5 font-extrabold text-clay-deep">Muy pronto</p>
        <h2 className="mt-3 font-serif text-2xl font-semibold leading-tight">Tu tarjeta de cliente frecuente, en el celular</h2>
        <p className="mt-1.5 text-lg">Junta un sello en cada visita a tus cafeterías favoritas y gana premios. Mientras llega, juega con esta de muestra.</p>
      </section>

      <LoyaltyCard
        card={{ name: APP_NAME, color: "forest", stamp: "bean", tagline: "Tarjeta de muestra", goal: GOAL, midAt: null, stamps }}
        back={{ cafeId: "muestra", owner: "Tú, muy pronto", prizes: [{ at: GOAL, label: "una sorpresa" }], terms: ["Es de muestra: no vale en ninguna cafetería"] }}
      />

      {full ? (
        <TearTicket
          cut={torn}
          onTear={() => setTorn(true)}
          cutLabel="Canjeado"
          title="Te ganaste"
          label="Un cafecito imaginario"
          detail="Este es de mentiritas. Los de verdad llegan pronto."
          stub={<p className="px-3">Se toma con los ojos cerrados</p>}
        />
      ) : null}

      <div className="flex items-center justify-between gap-4 pl-1">
        <p role="status" className="font-hand text-2xl leading-tight">
          {torn ? REDEEMED : WHISPERS[stamps]}
        </p>
        <button
          type="button"
          aria-label={full ? "Empezar otra tarjeta" : "Poner un sello de muestra"}
          onClick={press}
          className={`shrink-0 rounded-2xl px-3 py-1 transition duration-200 ease-spring active:translate-y-2 motion-reduce:transition-none ${COLOR_STYLES.forest.tint}`}
        >
          <RubberStamp className="w-14" />
        </button>
      </div>

      <AppLink href="/directorio" className="flex min-h-14 items-center justify-center rounded-2xl bg-forest px-4 text-center text-lg font-extrabold text-paper">
        Buscar dónde tomar café
      </AppLink>
    </>
  );
}
