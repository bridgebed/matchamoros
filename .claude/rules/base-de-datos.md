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
- El nivel (`cafe_plans`) y la marca (`cafe_brands`) van en su propia tabla y no en `cafes`: el encargado edita su renglón de `cafes`, así que ahí podría cambiarlos.
- Una función nueva nace ejecutable por `anon` y `authenticated` (permisos por defecto de `20261216120000_grant_api_roles.sql`). Si no es pública, la migración lleva su `revoke execute` explícito de `public`, `anon` y, si aplica, `authenticated`.
- Los permisos se prueban en `supabase/tests/permissions.sql`. Una tabla nueva agrega ahí quién la lee y quién la cambia; una función `security definer` nueva se agrega a la lista de las abiertas solo si es a propósito. Se corre con `npm run test:db`.
- Un guardado que toca varias tablas va en una función de la base, como `save_visit()` o `save_menu_items()`, para que no quede a medias.
- Supabase corta en 1,000 filas por consulta sin dar error: una lectura de tabla completa que pueda crecer se lee con `fetchAll` (`src/shared/lib/supabase/fetch-all.ts`), con `{ count: "exact" }` y un orden que termine en el id.
- Los datos de referencia van en la migración, de forma idempotente.
- `cafes.lat` y `cafes.lng` son columnas generadas; se escribe `location`.
- Actualiza también `src/shared/lib/supabase/database.types.ts` (`npm run db:types`, requiere el proyecto enlazado).
- Si falta la migración, lee sin tumbar la página: `isMissingTable` e `isMissingFunction` (`src/shared/lib/errors.ts`), sin repetir los códigos de error. Ejemplo: `src/modules/cafes/data/special-days.ts`.
