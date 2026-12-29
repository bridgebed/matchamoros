import type { ReactNode } from "react";
import { CafeBadge, SealIcon } from "@/modules/cafe-style";
import type { CafeSeal } from "@/modules/cafe-style/domain";
import { BeanIcon } from "@/shared/ui/icons";
import type { DirectoryCafe } from "../domain/types";
import { PhotoCover } from "./photo-cover";

/**
 * Arranque de la ficha según su plantilla: portada, logotipo, nombre y frase.
 * `children` es lo que sale igual en todas: si está abierto, calificación y cómo llegar.
 */
export function ProfileHero({ cafe, back, edit, notice, children }: { cafe: DirectoryCafe; back: ReactNode; edit?: ReactNode; notice?: ReactNode; children: ReactNode }) {
  const { logoUrl, seal, tagline, page } = cafe.branding;
  const hasPhoto = cafe.photos.length > 0;
  const cover = hasPhoto ? <PhotoCover slug={cafe.slug} photos={cafe.photos} name={cafe.name} /> : <EmptyCover seal={seal} />;

  if (page.template === "vitrina") {
    return (
      <div className="flex flex-col gap-4">
        <ProfileCover back={back} edit={edit} tall hasPhoto={hasPhoto}>
          {cover}
          {/* No tapa la portada: las fotos se siguen deslizando debajo. */}
          <header className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end gap-4 bg-linear-to-t from-black/85 via-black/60 to-transparent px-5 pb-6 pt-28 text-white">
            <CafeBadge logoUrl={logoUrl} seal={seal} name={cafe.name} />
            <div className="min-w-0">
              <h1 className="font-serif text-4xl font-semibold leading-tight wrap-anywhere">{cafe.name}</h1>
              {tagline ? <p className="mt-1 font-serif text-lg italic leading-snug">{tagline}</p> : null}
            </div>
          </header>
        </ProfileCover>
        <Facts notice={notice}>{children}</Facts>
      </div>
    );
  }

  if (page.template === "cartel") {
    return (
      <div className="flex flex-col gap-4">
        <div className="relative -mx-5 overflow-hidden rounded-b-[2rem] bg-forest text-paper lg:mx-0 lg:rounded-[2rem]">
          <div className="absolute inset-0">
            <EmptyCover seal={seal} />
          </div>
          <header className="relative flex flex-col items-center gap-4 px-8 pb-10 pt-[calc(max(1rem,env(safe-area-inset-top))+3.5rem)] text-center">
            <CafeBadge logoUrl={logoUrl} seal={seal} name={cafe.name} className="size-32 [&_svg]:size-14" />
            <h1 className="font-serif text-5xl font-semibold leading-none wrap-anywhere">{cafe.name}</h1>
            {tagline ? <p className="font-serif text-xl italic leading-snug">{tagline}</p> : null}
          </header>
          <CornerSlots back={back} edit={edit} />
        </div>
        <Facts notice={notice}>{children}</Facts>
        {hasPhoto ? <div className="relative h-64 overflow-hidden rounded-3xl bg-forest lg:h-80">{cover}</div> : null}
      </div>
    );
  }

  return (
    <div>
      <ProfileCover back={back} edit={edit} hasPhoto={hasPhoto}>{cover}</ProfileCover>
      <header className="vt-ficha relative mx-0 -mt-10 flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-soft lg:mx-6">
        {notice}
        <div className="flex items-center gap-4">
          <CafeBadge logoUrl={logoUrl} seal={seal} name={cafe.name} />
          <div className="min-w-0">
            <h1 className="font-serif text-3xl font-semibold leading-tight wrap-anywhere">{cafe.name}</h1>
            {tagline ? <p className="mt-1 font-serif italic leading-snug text-forest">{tagline}</p> : null}
          </div>
        </div>
        {children}
      </header>
    </div>
  );
}

const Facts = ({ notice, children }: { notice?: ReactNode; children: ReactNode }) => (
  <div className="flex flex-col gap-3 rounded-3xl bg-card p-5 shadow-soft">
    {notice}
    {children}
  </div>
);

const CornerSlots = ({ back, edit }: { back: ReactNode; edit?: ReactNode }) => (
  <>
    <div className="absolute left-4 top-[max(1rem,env(safe-area-inset-top))]">{back}</div>
    <div className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))]">{edit}</div>
  </>
);

/** Marco de la portada: de borde a borde en el celular, con los botones de regresar y editar flotando encima. `hasPhoto` la une con la foto de la lista (photo-morph). */
export function ProfileCover({ back, edit, tall = false, hasPhoto = false, children }: { back: ReactNode; edit?: ReactNode; tall?: boolean; hasPhoto?: boolean; children?: ReactNode }) {
  return (
    <div
      data-cafe-cover={hasPhoto ? "" : undefined}
      className={`relative -mx-5 overflow-hidden rounded-b-[2rem] bg-forest lg:mx-0 lg:rounded-[2rem] ${tall ? "h-[min(34rem,72svh)]" : "h-72 lg:h-96"}`}
    >
      {children}
      <CornerSlots back={back} edit={edit} />
    </div>
  );
}

const MOTIF: readonly { left: string; top: string; rotate: number; seal?: boolean }[] = [
  { left: "26%", top: "12%", rotate: -20 },
  { left: "58%", top: "8%", rotate: 25, seal: true },
  { left: "86%", top: "20%", rotate: -10 },
  { left: "8%", top: "48%", rotate: 30, seal: true },
  { left: "42%", top: "40%", rotate: -35 },
  { left: "72%", top: "48%", rotate: 15 },
  { left: "22%", top: "70%", rotate: 10 },
  { left: "56%", top: "72%", rotate: -15, seal: true },
  { left: "90%", top: "68%", rotate: 35 },
];

/** Sin fotos: granos y el sello de la cafetería sobre su color. */
function EmptyCover({ seal }: { seal: CafeSeal }) {
  return (
    <div aria-hidden className="size-full text-paper">
      {MOTIF.map(({ left, top, rotate, seal: isSeal }) => (
        <span key={`${left}${top}`} className="absolute opacity-25" style={{ left, top, transform: `rotate(${rotate}deg)` }}>
          {isSeal ? <SealIcon seal={seal} size={26} /> : <BeanIcon size={24} filled={false} />}
        </span>
      ))}
    </div>
  );
}
