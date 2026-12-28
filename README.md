# Matchamoros

PWA de cultura de café local en Matamoros: un **diario de café** privado y un **directorio público** de cafeterías con mapa, filtros y "Voy a tener suerte".

Stack: Next.js (App Router) + TypeScript · Tailwind CSS · Supabase (Postgres + PostGIS, Auth, RLS, Storage) · Vercel.

## Estructura

```
src/
  app/                 Rutas de Next.js (solo componen módulos)
  modules/             Dominio por módulo; se importan solo por su index.ts
  shared/              Config, clientes de Supabase y UI común
  proxy.ts             Refresca la sesión y protege /diario
supabase/
  migrations/          Esquema, políticas RLS y funciones (SQL versionado)
  seed.sql             Catálogo inicial de atributos
```

Qué hace cada módulo y las reglas para cambiar el código están en [`CLAUDE.md`](CLAUDE.md) y, por tema, en [`.claude/rules/`](.claude/rules/).

## Puesta en marcha

### 1. Supabase

1. Crea un proyecto gratis en [supabase.com](https://supabase.com).
2. En **Authentication > Users > Add user**, crea tu usuario con correo y contraseña (marca *Auto Confirm User*). Las demás personas piden su cuenta en la app (ver el paso 7). Para ponerle contraseña a un usuario que ya existe, usa el SQL Editor:
   ```sql
   update auth.users
   set encrypted_password = extensions.crypt('TU_CONTRASEÑA', extensions.gen_salt('bf'))
   where email = 'TU_CORREO';
   ```
   Después puedes cambiarla desde la app en **Mi diario > Mi cuenta**.
3. En **Authentication > URL Configuration**, pon `Site URL` con tu dominio de Vercel y agrega a **Redirect URLs**: `http://localhost:3000/auth/callback` y `https://TU-APP.vercel.app/**` (con los asteriscos, para que se pueda volver a las tarjetas después de Google).
4. El login es con correo y contraseña. Si la olvidas, la app manda un código por correo. En **Authentication > Emails > Magic Link**, cambia la plantilla para que incluya el código de 6 dígitos y un enlace que funcione en cualquier navegador:
   ```html
   <h2>Entra a Matchamoros</h2>
   <p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Abrir mi diario</a></p>
   <p>O escribe este código en la app: <strong>{{ .Token }}</strong></p>
   ```
   Con la plantilla por defecto el enlace solo funciona si se abre en el mismo navegador donde se pidió (flujo PKCE), y falla si la app está instalada como PWA.
5. Aplica la migración y el seed. Con la CLI:
   ```bash
   npx supabase login
   npx supabase link --project-ref TU_PROJECT_REF
   npm run db:push
   npx supabase db push --include-seed
   ```
   O copia el contenido de `supabase/migrations/*.sql` y luego `supabase/seed.sql` en el **SQL Editor**.
6. Hazte administrador (después de crear tu usuario):
   ```sql
   update public.profiles set is_admin = true
   where id = (select id from auth.users where email = 'TU_CORREO');
   ```
7. Para recibir solicitudes de acceso, en **Authentication > Sign In / Providers** activa *Allow new users to sign up* y, en **Email**, desactiva *Confirm email* (el correo incluido en Supabase solo llega a miembros de tu organización; si configuras un SMTP propio puedes dejarlo activo). Las cuentas nuevas no ven ni guardan nada hasta que las apruebas en **Administración > Usuarios**. Con 20 solicitudes sin revisar se dejan de recibir más, y tampoco podrás crear usuarios desde Supabase hasta que revises o borres algunas.
8. Para las tarjetas de cliente frecuente, en **Authentication > Sign In / Providers** activa *Allow new users to sign up* y *Allow anonymous sign-ins*: así la gente saca su tarjeta con solo su nombre. Mientras *Allow anonymous sign-ins* esté apagado, `/tarjetas` muestra el anuncio de "Muy pronto"; al encenderlo, las tarjetas abren solas en unos minutos. Supabase abre máximo 30 de esas sesiones por hora desde la misma red; si una cafetería comparte su wifi, sube el límite en **Authentication > Rate Limits**.
   Opcional, para que cada quien guarde su tarjeta en Google: activa ahí mismo *Allow manual linking* y el proveedor **Google** con tu ID y secreto de cliente de Google Cloud (gratis). El botón aparece solo cuando Google está activo.

### 2. Local

```bash
cp .env.example .env.local   # llena URL y publishable key (Project Settings > API Keys)
npm install
npm run dev
```

### 3. Vercel

1. Importa el repo en [vercel.com/new](https://vercel.com/new).
2. Agrega las variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Cada push a `main` se publica solo.

### 4. GitHub Actions

- `CI`: lint, typecheck, pruebas, build y permisos de la base en cada push y PR.
- `Mantener Supabase activo`: llama a `public.ping()` cada día para que el plan Free no pause el proyecto. Necesita los secretos `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` (Settings > Secrets and variables > Actions).

### Dar acceso a una cafetería

1. La persona crea su cuenta en **Diario > Solicitar acceso** (`/login/solicitar`).
2. En **Administración > Usuarios**, dale acceso; luego toca su nombre y asígnale su cafetería.

Al entrar a su diario verá su cafetería y podrá editar datos, horario, menú, promos y fotos (hasta 20). Los cambios se ven de inmediato. No puede publicarla ni ocultarla, ni abrir el resto del panel. Para quitarle la cafetería, usa **Quitar** en el mismo lugar.

### Nuevas migraciones

Cada vez que llegue un archivo nuevo a `supabase/migrations/`, aplícalo con `npm run db:push` o pegándolo en el **SQL Editor**. Las migraciones traen los datos de referencia que la app necesita (categorías del menú y atributos), así que no hace falta volver a correr el seed.

## Mapa

El mapa usa MapLibre con mosaicos gratuitos de [OpenFreeMap](https://openfreemap.org). Al instalar dependencias, `postinstall` copia el worker de MapLibre a `public/vendor/` (no se versiona).

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run lint` | ESLint, incluye la regla de fronteras entre módulos |
| `npm run typecheck` | Tipos de rutas + TypeScript |
| `npm test` | Pruebas de dominio con Vitest |
| `npm run test:db` | Aplica las migraciones en un Postgres local con PostGIS y revisa los permisos (necesita `psql`; la conexión va en `PGHOST`, `PGUSER` y `PGPASSWORD`) |
| `npm run build` | Build de producción |
| `npm run db:push` | Aplica migraciones al proyecto de Supabase enlazado |
| `npm run db:types` | Genera los tipos de la base de datos |
