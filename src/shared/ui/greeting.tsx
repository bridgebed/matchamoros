"use client";

import { useSyncExternalStore } from "react";
import { APP_NAME, APP_TIME_ZONE } from "@/shared/lib/config";
import { greetingFor } from "@/shared/lib/datetime";

const noop = () => () => {};

/** Saludo según la hora del celular. En el servidor (y antes de hidratar) muestra el nombre de la app. */
export function Greeting() {
  const greeting = useSyncExternalStore(
    noop,
    () => greetingFor(new Date(), APP_TIME_ZONE),
    () => null,
  );
  return <>{greeting ?? APP_NAME}</>;
}
