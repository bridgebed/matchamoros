---
paths:
  - "src/modules/loyalty/**"
  - "src/app/tarjetas/**"
  - "src/app/diario/cafeterias/*/cliente-frecuente/**"
  - "supabase/migrations/*loyalty*"
---

# Cliente frecuente

- La cafetería define diseño, visitas y premios; el cliente enseña un código de 5 minutos y el mostrador pone el sello.
- Las tarjetas están abiertas solo si Supabase permite sesiones anónimas (`isLoyaltyOpen()`). Cerradas, `/tarjetas` muestra `ComingSoon`, `loadLoyaltyPrograms()` sale vacía y no se borra nada: lo nuevo que invite a sacar o sellar una tarjeta debe respetarlo.
- Las tablas `loyalty_*` están cerradas: todo pasa por funciones de la base, que revisan quién atiende (`loyalty_is_staff`) y el nivel de la cafetería.
- El cliente tiene una sesión anónima o de Google **sin perfil**: `getAccess()` le da `null` y no entra al diario.
- `LoyaltyCard` mide todo en `cqw`; con `back` es la del cliente y se voltea. El sello cae solo si el celular no lo había visto (`localStorage`, `sellos-vistos:<cafetería>`), no por la dirección.
- Las máscaras y filtros SVG llevan `useId`: Next conserva pantallas ocultas y un id repetido podría apuntar a la escondida.
- Cambiar premios o visitas no afecta las tarjetas empezadas.
