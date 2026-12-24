import type { ComponentType } from "react";
import { BookIcon, CupIcon, HeartIcon, LeafIcon, MusicIcon, SealBeanIcon, StarIcon, SunIcon } from "@/shared/ui/icons";
import type { CafeSeal } from "../domain/style";

const SEAL_ICONS: Record<CafeSeal, ComponentType<{ size?: number; className?: string }>> = {
  bean: SealBeanIcon,
  cup: CupIcon,
  heart: HeartIcon,
  leaf: LeafIcon,
  sun: SunIcon,
  music: MusicIcon,
  book: BookIcon,
  star: StarIcon,
};

export function SealIcon({ seal, size, className }: { seal: CafeSeal; size?: number; className?: string }) {
  const Icon = SEAL_ICONS[seal];
  return <Icon size={size} className={className} />;
}

/** Foto de perfil redonda: el logotipo o, si no tiene, su sello sobre el color de la ficha. */
export function CafeBadge({ logoUrl, seal, name, className = "size-18" }: { logoUrl: string | null; seal: CafeSeal; name: string; className?: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full text-paper ring-4 ring-leaf ${logoUrl ? "bg-white" : "bg-forest"} ${className}`}>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- ya viene comprimido y servido por Supabase
        <img src={logoUrl} alt={`Logotipo de ${name}`} className="size-full object-cover" />
      ) : (
        <SealIcon seal={seal} size={32} />
      )}
    </span>
  );
}
