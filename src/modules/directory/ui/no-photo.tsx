import { BeanIcon } from "@/shared/ui/icons";
import type { DirectoryCafe } from "../domain/types";

/** En el lugar de la foto cuando no hay: el logotipo si tiene, o un grano. `className` da el tamaño. */
export function NoPhoto({ cafe, className }: { cafe: Pick<DirectoryCafe, "branding">; className: string }) {
  const { logoUrl } = cafe.branding;
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center overflow-hidden rounded-2xl ${logoUrl ? "bg-white" : "bg-leaf"} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {logoUrl ? <img src={logoUrl} alt="" loading="lazy" className="size-full object-contain" /> : <BeanIcon size={20} />}
    </span>
  );
}
