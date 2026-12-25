---
paths:
  - "src/**/ui/**"
  - "src/app/**/*.tsx"
  - "src/app/globals.css"
---

# Diseño "Sobremesa"

- Colores, tipografías y sombras: tokens de `@theme` en `src/app/globals.css`. Úsalos (`bg-forest`, `text-ink`, `bg-card`) en vez de valores sueltos.
- `font-serif` (Fraunces) para títulos, `font-sans` (Nunito) para el cuerpo, `font-hand` (Caveat) solo para notas del diario.
- Verde `forest` para la acción principal; terracota `clay` solo para la acción especial.
- Primero celular: áreas táctiles de 44 px o más. El diseño de escritorio empieza en `lg` (1024 px).
- La edición se hace en hojas (`SheetRow` abre un `Sheet`) y el resultado se avisa con un toast. Lo que falta va en `gap` ("Falta: precio") y pone el botón; un renglón opcional vacío lleva solo la flecha. `SheetFlow` abre renglones desde otra parte o varios de corrido.
- Mientras algo carga va su silueta (`Skeleton`, `SkeletonList`), no un texto. Las fotos públicas de Supabase van con `Photo`, que baja el tamaño que se ve; las de visitas son privadas y siguen con `<img>`.
- Movimiento: curvas `ease-glide` (sin rebote: hojas, barra) y `ease-spring` (rebote ligero, solo en cosas chicas) y animaciones de `globals.css`. Todo respeta "reducir movimiento" (`motion-safe:` o `prefersReducedMotion()`). Botones y enlaces `flex` ya se hunden al tocarlos.
- No le pongas `scale` ni `translate` a un pin de MapLibre: lo mueve de lugar. Va en su dibujo.
