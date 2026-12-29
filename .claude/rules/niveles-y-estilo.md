---
paths:
  - "src/modules/cafe-style/**"
  - "src/modules/plans/**"
  - "src/modules/directory/ui/cafe-profile.tsx"
  - "src/modules/directory/ui/profile-hero.tsx"
  - "src/app/diario/admin/niveles/**"
  - "src/app/diario/cafeterias/**"
---

# Niveles y estilo de las cafeterías

**Niveles (`plans`):** Básico, Plus y Pro. El administrador los asigna en la ficha y decide qué incluye cada uno en `/diario/admin/niveles`; no hay cobro en línea.
- Pregunta por lo que incluye el nivel, nunca por su nombre: `includes(planOf(...))` y, en SQL, `cafe_has_feature()`. Algo nuevo que dependa del nivel es una clave en `PLAN_FEATURES`.
- Lo que un nivel no incluye no se muestra (`limitToPlan`), pero se conserva.
- Pro va primero en las promociones, siempre con la etiqueta "Destacado". El nivel nunca cambia calificaciones ni el orden del directorio, y estar en el directorio siempre es gratis.

**Estilo (`cafe-style`):** logotipo, color, sello, frase y destacados, en `cafe_styles.style` (jsonb).
- Una opción nueva va en `src/modules/cafe-style/domain/style.ts` con su valor normal, sin migración.
- El color cambia `forest` y `leaf` dentro de `[data-cafe-color]` (`src/app/globals.css`).
- La página Pro (`style.page`, `src/modules/cafe-style/domain/page.ts`) es una plantilla (`src/modules/directory/ui/profile-hero.tsx`) y bloques en orden. Un bloque nuevo se agrega en `PAGE_BLOCKS` y se dibuja en `src/modules/directory/ui/cafe-profile.tsx`.
- Calificación, estado y cómo llegar no se pueden ocultar.

**Ficha:** qué le falta se define solo en `src/modules/cafes/domain/profile.ts` (`PROFILE_GAPS`); lo usan la ficha, la lista y el panel.
- Un enlace que abre una hoja de la ficha se arma con `editCafeHref`; las hojas posibles son `EDIT_SHEETS` y el menú de tres puntos de la ficha pública sale de `QUICK_EDITS` (`src/modules/cafes/domain/edit-links.ts`).
