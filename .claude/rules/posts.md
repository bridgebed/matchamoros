---
paths:
  - "src/modules/posts/**"
  - "src/app/diario/admin/posts/**"
  - "src/app/diario/cafeterias/*/posts/**"
  - "src/app/globals.css"
---

# Posts de Instagram

- Imágenes y texto de una cafetería, un anuncio (promo, horario especial, menú o aviso) o una lista, y el letrero con el QR de cada ficha (`src/shared/lib/qr.ts`). Se dibujan en un canvas del celular; no guardan nada.
- Las listas usan filtros predefinidos (`src/modules/posts/domain/lists.ts`), nunca SQL desde la pantalla.
- Hay dos diseños: "Día a día" (parecido al sitio) y "Ocasión especial" (rótulo completo), en `src/modules/posts/ui/draw/`.
- `src/modules/posts/ui/draw/theme.ts` repite los colores de `src/app/globals.css` porque el canvas no lee Tailwind: cámbialos en los dos lados.
- Con `brand` salen con el logotipo, el color y el Instagram de la cafetería (pantalla para encargados).
- Las letras de `public/fonts/` solo se bajan al abrir esa pantalla.
