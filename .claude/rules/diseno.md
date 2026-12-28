---
paths:
  - "src/**/ui/**"
  - "src/app/**/*.tsx"
  - "src/app/globals.css"
---

# Diseño "Sobremesa"

- Colores, tipografías y sombras: tokens de `@theme` en `src/app/globals.css`. Úsalos (`bg-forest`, `text-ink`, `bg-card`) en vez de valores sueltos.
- `font-serif` (Fraunces) para títulos, `font-sans` (Nunito) para el cuerpo, `font-hand` (Caveat) solo para notas del diario y el nombre del dueño en su tarjeta.
- `.cartulina` (`globals.css`) da textura de papel grueso a lo que imita algo físico: tarjetas de cliente frecuente, vales, tarjetero y la lista del directorio. Ahí también van `.tinta` y las muescas de boleto `.talon-izq` y `.talon-der`; úsalos con medida, no en cada pantalla.
- Verde `forest` para la acción principal; terracota `clay` solo para la acción especial.
- Primero celular: áreas táctiles de 44 px o más. El diseño de escritorio empieza en `lg` (1024 px).
- La edición se hace en hojas (`SheetRow` abre un `Sheet`) y el resultado se avisa con un toast. Lo que falta va en `gap` ("Falta: precio") y pone el botón; un renglón opcional vacío lleva solo la flecha. `SheetFlow` abre renglones desde otra parte o varios de corrido.
- Mientras algo carga va su silueta (`Skeleton`, `SkeletonList`), no un texto. Las fotos públicas de Supabase van con `Photo`, que baja el tamaño que se ve; las de visitas son privadas y siguen con `<img>`.
- Movimiento: curvas `ease-glide` (sin rebote: hojas, barra) y `ease-spring` (rebote ligero, solo en cosas chicas) y animaciones de `globals.css`. Todo respeta "reducir movimiento" (`motion-safe:` o `prefersReducedMotion()`). Botones y enlaces `flex` ya se hunden al tocarlos: con el dedo `:active` casi no se ve, así que `PressFeedback` marca `data-pressed` y la variante `active:` cubre los dos.
- En Vercel, `usePathname()` da `/index` al regenerar la portada (en local no pasa). Si algo se pinta según la ruta, trátalo como `/`, como en `BottomNav`. Para probarlo: `NEXT_PRIVATE_MINIMAL_MODE=1 npx next start` y pide `/index` con el encabezado `x-matched-path: /index`.
- No le pongas `scale` ni `translate` a un pin de MapLibre: lo mueve de lugar. Va en su dibujo.
- Un enlace a una ficha con su foto es `CafeLink` (`src/modules/directory/ui/`): la descarga de antemano y hace crecer la foto hasta la portada.
- Los demás enlaces entre pantallas son `AppLink` (`src/shared/ui/`), no `next/link`: la nueva entra de lado (`slide="prev"` al regresar; `BackLink` ya lo trae). Con `router.push`, usa `slideTo`. Todo pasa por `src/shared/lib/view-transition.ts`. No agregues `<ViewTransition>` de React: competiría con ella y no anima el regreso.
