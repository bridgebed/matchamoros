"use client";

import type { ComponentProps } from "react";
import type { LocalMoment } from "@/modules/cafes/domain";
import { CafeProfile } from "./cafe-profile";
import { useNow } from "./use-now";

/** Ficha pública con la hora al día: el resto se descarga de antemano y abre sin esperar al servidor. */
export function LiveCafeProfile({ serverNow, ...profile }: Omit<ComponentProps<typeof CafeProfile>, "now"> & { serverNow: Promise<LocalMoment> }) {
  return <CafeProfile {...profile} now={useNow(serverNow)} />;
}
