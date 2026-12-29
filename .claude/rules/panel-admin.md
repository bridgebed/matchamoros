---
paths:
  - "src/modules/admin/**"
  - "src/modules/catalogs/**"
  - "src/modules/stats/**"
  - "src/modules/suggestions/**"
  - "src/app/diario/admin/**"
  - "src/app/api/estadisticas/**"
---

# Panel de administración

- El panel muestra totales; cada total abre su propia pantalla con buscador y filtros. Las listas largas usan `ShowMoreList`. No agregues secciones que se expandan con listas sin límite.
- `admin` lee el catálogo completo, con lo oculto. Sus páginas revisan `isAdmin()`.
- La lista de cafeterías con lo que le falta a cada una es `/diario/cafeterias?falta=horario`: no hagas otra pantalla para lo mismo.
- `catalogs` edita los datos de referencia (características, categorías del menú, tipos de evento, aspectos y estados de ánimo): alta, orden y borrado. Los íconos que se eligen ahí se pintan con `NamedIcon`.
- `stats`: `trackCafe()` avisa a `/api/estadisticas`. Se guardan totales por día, sin datos de quien visita. Se cuenta para todas las cafeterías, pero cada una lo ve solo si su nivel lo incluye.
- `/diario/admin/estadisticas` compara cafeterías (`buildOverview`): cada bloque debe llevar a una acción y enseña 3; su lista completa va en `estadisticas/cafeterias?lista=`. Con pocas visitas no se señala a nadie: respeta esos mínimos.
- `trackSearch()` cuenta en `search_stats` los textos que ninguna cafetería tiene y los filtros usados; solo el administrador los lee. El texto lo escribe cualquiera: pasa por `toCountableSearch` y la base repite esas reglas (`track_search`), pone un tope diario y borra a los 90 días.
- `suggestions`: cambios a una ficha (`cafe_suggestions`, `suggest_change()`) y cafeterías que faltan (`new_cafe_suggestions`, `suggest_cafe()`). Las manda cualquiera, sin cuenta; cada función repite las reglas de la app y pone los topes. Se mandan con el cliente público, para que no queden ligadas a una cuenta. Solo las lee el administrador: pueden traer quejas, así que el encargado no las ve. Nunca cambian la ficha solas.
