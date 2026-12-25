---
paths:
  - "src/modules/admin/**"
  - "src/modules/catalogs/**"
  - "src/modules/stats/**"
  - "src/app/diario/admin/**"
  - "src/app/api/estadisticas/**"
---

# Panel de administración

- El panel muestra totales; cada total abre su propia pantalla con buscador y filtros. Las listas largas usan `ShowMoreList`. No agregues secciones que se expandan con listas sin límite.
- `admin` lee el catálogo completo, con lo oculto. Sus páginas revisan `isAdmin()`.
- La lista de cafeterías con lo que le falta a cada una es `/diario/cafeterias?falta=horario`: no hagas otra pantalla para lo mismo.
- `catalogs` edita los datos de referencia (características, categorías del menú, tipos de evento, aspectos y estados de ánimo): alta, orden y borrado. Los íconos que se eligen ahí se pintan con `NamedIcon`.
- `stats`: `trackCafe()` avisa a `/api/estadisticas`. Se guardan totales por día, sin datos de quien visita. Se cuenta para todas las cafeterías, pero cada una lo ve solo si su nivel lo incluye.
