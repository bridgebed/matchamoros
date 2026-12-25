---
paths:
  - "src/modules/loyalty/**"
  - "src/app/tarjetas/**"
  - "src/app/diario/cafeterias/*/cliente-frecuente/**"
  - "supabase/migrations/*loyalty*"
---

# Cliente frecuente

- La cafetería define diseño, visitas y premios; el cliente enseña un código de 5 minutos y el mostrador pone el sello.
- Las tablas `loyalty_*` están cerradas: todo pasa por funciones de la base, que revisan quién atiende (`loyalty_is_staff`) y el nivel de la cafetería.
- El cliente tiene una sesión anónima o de Google **sin perfil**: `getAccess()` le da `null` y no entra al diario.
- Cambiar premios o visitas no afecta las tarjetas empezadas.
