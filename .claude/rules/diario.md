---
paths:
  - "src/modules/journal/**"
  - "src/modules/badges/**"
  - "src/modules/photos/**"
  - "public/sw.js"
  - "src/shared/ui/service-worker.tsx"
  - "src/app/diario/visitas/**"
  - "src/app/diario/admin/insignias/**"
  - "src/app/diario/admin/fotos/**"
  - "src/app/diario/fotos/**"
---

# Diario, insignias y fotos

- **Privacidad:** las visitas son privadas. Lo único público es el promedio por cafetería (`cafe_ratings()`), a partir de 3 personas y sin decir quién. Las fotos de una visita son privadas hasta que su dueño las comparte y el administrador las publica (`share_status`).
- **Sin señal:** las visitas se encolan en IndexedDB (`src/modules/journal/offline/`) y `save_visit()` es idempotente por el id que genera el celular: conserva ese id al reintentar. `public/sw.js` está escrito a mano; sube `VERSION` cuando lo cambies.
- **Calendario y pasaporte:** los sellos y la racha se calculan de las visitas y no se guardan. Una visita nueva se captura por pasos; al editar, todo junto.
- **Insignias:** la regla y la apariencia son jsonb (`badges.rule`, `badges.look`). Una forma nueva de contar o de filtrar va en `src/modules/badges/domain/badges.ts`, sin migración. `loadMyBadges()` guarda en `badge_awards` lo que se cumple al abrir el diario o registrar una visita; lo ganado se queda para siempre y es privado.
- **Almacenes de fotos:** las de visitas van en `visit-photos`, privado, y se ven en `/diario/fotos/…`, que revisa la sesión; nunca les pongas `getPublicUrl`. Al publicar una se copia a `cafe-photos/shared/` (`photos.public_path`), y esa copia se borra antes de cambiar o borrar la foto: después ya no habría permiso.
- **Fotos:** se comprimen en el celular y suben directo a Storage. Los topes por visita y por ficha están en `src/modules/photos/domain/photo.ts` y también en la base: cámbialos en los dos lados.
