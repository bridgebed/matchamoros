"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, type ReactNode } from "react";
import { findVisible } from "@/shared/lib/view-transition";
import type { DirectoryCafe } from "../domain/types";
import { morphPhoto, rememberLoadedPhoto } from "./photo-morph";

/** Enlace a la ficha de una cafetería: la descarga de antemano y, si trae foto, la foto crece hasta ser la portada. */
export function CafeLink({ cafe, onClick, className, children }: { cafe: DirectoryCafe; onClick?: () => void; className: string; children: ReactNode }) {
  const router = useRouter();
  const ref = useRef<HTMLAnchorElement>(null);
  const href = `/c/${cafe.slug}`;
  // La plantilla "cartel" no abre con la foto: ahí no hay en qué convertirla.
  const hasCover = cafe.photos.length > 0 && cafe.branding.page.template !== "cartel";
  return (
    <Link
      ref={ref}
      href={href}
      prefetch
      data-cafe={cafe.slug}
      onClick={onClick}
      onNavigate={(event) => {
        const image = ref.current?.querySelector("img");
        if (!hasCover || !image) return;
        event.preventDefault();
        rememberLoadedPhoto(cafe.slug, image);
        morphPhoto(image, () => router.push(href), () => findVisible("[data-cafe-cover]"));
      }}
      className={className}
    >
      {children}
    </Link>
  );
}
