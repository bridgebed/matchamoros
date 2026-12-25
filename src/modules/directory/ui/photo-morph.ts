import { canTransition, transitionTo } from "@/shared/lib/view-transition";

/** Nombre compartido por la foto de la lista y la portada de la ficha (sus estilos van en globals.css). */
const PHOTO = "foto-cafeteria";

let lastPhoto: { slug: string; src: string } | null = null;

/** La foto que ya bajó la lista, para que la portada no salga vacía mientras llega la grande. */
export const loadedPhoto = (slug: string) => (lastPhoto?.slug === slug ? lastPhoto.src : null);

export function rememberLoadedPhoto(slug: string, image: HTMLImageElement) {
  if (image.complete && image.naturalWidth > 0) lastPhoto = { slug, src: image.currentSrc };
}

function onScreen(el: HTMLElement) {
  const { top, bottom } = el.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight;
}

/** Cambia de pantalla mientras `from` se convierte en lo que devuelve `findTarget`. Si no se puede animar, solo navega. */
export function morphPhoto(from: HTMLElement | null, navigate: () => void, findTarget: () => HTMLElement | null) {
  if (!from || !onScreen(from) || !canTransition()) return navigate();
  let target: HTMLElement | null = null;
  from.style.viewTransitionName = PHOTO;
  transitionTo(
    navigate,
    () => {
      target = findTarget();
      if (!target) return false;
      from.style.viewTransitionName = "";
      target.style.viewTransitionName = PHOTO;
      return true;
    },
    {
      onFinish: () => {
        from.style.viewTransitionName = "";
        if (target) target.style.viewTransitionName = "";
      },
    },
  );
}
