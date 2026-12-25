---
paths:
  - "supabase/**"
  - "src/modules/*/data/**"
  - "src/shared/lib/supabase/**"
---

# Base de datos

- No edites una migración que ya está en `main`: crea otra `AAAAMMDDHHMMSS_nombre.sql` en `supabase/migrations/`, con fecha posterior a la última.
- Cada tabla nueva lleva RLS, políticas y `grant` explícitos para `anon`/`authenticated`. Sin grants, Postgres responde 42501 antes de llegar a RLS.
- Quién puede qué, en las políticas:
  - `is_admin()`: escribe el catálogo.
  - `manages_cafe(id)`: el encargado escribe lo de su cafetería. Una tabla nueva ligada a una cafetería necesita también esta política.
  - `has_access()`: la cuenta está aprobada. `authenticated` incluye cuentas sin aprobar y clientes con tarjeta: una política nueva no debe confiar solo en ese rol.
  - `cafe_has_feature(id, clave)`: el nivel de la cafetería lo incluye.
- Los datos de referencia van en la migración, de forma idempotente.
- `cafes.lat` y `cafes.lng` son columnas generadas; se escribe `location`.
- Actualiza también `src/shared/lib/supabase/database.types.ts` (`npm run db:types`, requiere el proyecto enlazado).
- Si falta la migración, lee sin tumbar la página: `isMissingTable` e `isMissingFunction` (`src/shared/lib/errors.ts`). Ejemplo: `src/modules/cafes/data/special-days.ts`.
