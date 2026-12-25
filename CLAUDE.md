@AGENTS.md

# Matchamoros: guía para trabajar en el código

PWA de cultura de café en Matamoros con dos partes: un **diario privado** (`/diario`: cada quien ve solo el suyo; el administrador edita todas las cafeterías y cada encargado, solo la suya) y un **directorio público** de cafeterías. Lo que se captura en el diario alimenta el directorio. Se usa sobre todo en el celular y debe costar $0 (planes gratuitos).

Lee esto antes de explorar; abre solo los archivos del módulo que vas a tocar. La puesta en marcha (Supabase, Vercel, correo) está en `README.md`.

## Convenciones generales

- Textos de la interfaz, comentarios, commits y PRs en español de México. Identificadores en inglés.
- Prefiere código propio y pequeño antes que otra dependencia o un servicio de pago.
- Simple, sin duplicar: busca primero en `src/shared/` antes de crear un helper o componente.

## Comandos

```bash
npm ci             # también copia el worker de MapLibre a public/vendor/
npm run lint       # incluye las fronteras entre módulos
npm run typecheck
npm test           # Vitest; un solo archivo: npx vitest run <ruta>
npm run build
```

El CI corre los cuatro últimos en cada PR. `build` necesita `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; sirven valores de ejemplo (ver `.github/workflows/ci.yml`), no se conecta a la base.

## Dónde está cada cosa

| Pantalla | Ruta en `src/app/` | Módulo principal |
| --- | --- | --- |
| Descubrir (inicio) | `(public)/page.tsx` | `directory` (`ui/discover.tsx`) |
| Directorio: lista, mapa, filtros | `directorio/` | `directory` (`ui/directory.tsx`) |
| Ficha pública | `c/[slug]/` | `directory` (`ui/cafe-profile.tsx`) |
| Diario y visitas | `diario/`, `diario/visitas/` | `journal` |
| Alta, edición e importación de cafeterías | `diario/cafeterias/` | `cafes`; la ficha `[id]` también usa `cafe-style`, `plans`, `menu`, `photos`, `happenings`, `journal` y `users`. La abren el administrador y los encargados; lo demás (`(catalogo)/`), solo el administrador |
| Panel de administración y posts | `diario/admin/`, `diario/admin/posts/` | `admin`, `posts` |
| Niveles de las cafeterías | `diario/admin/niveles/` | `plans` |
| Catálogos | `diario/admin/catalogos/` | `catalogs` |
| Insignias del diario | `diario/admin/insignias/` | `badges` |
| Cliente frecuente: tarjetas y código del cliente | `tarjetas/` | `loyalty` |
| Cliente frecuente: diseño, sellar y resumen | `diario/cafeterias/[id]/cliente-frecuente/` | `loyalty` |
| Usuarios y solicitudes de acceso | `diario/admin/usuarios/` | `users` |
| Fotos que comparten los usuarios | `diario/admin/fotos/` | `photos` |
| Entrar, solicitar acceso y cuenta | `login/`, `login/solicitar/`, `auth/`, `diario/cuenta/` | `auth` |

Módulos en `src/modules/`:

- `auth`: correo y contraseña, con código por correo como respaldo. Solicitar acceso crea la cuenta, que nace pendiente.
- `users`: aprobar o quitar el acceso al diario y borrar solicitudes; la base acepta hasta 20 sin revisar. `getAccess()` (`shared/lib/actions.ts`) dice si la sesión es `admin`, `member`, `pending` o `blocked`; `AccessGuard` protege secciones desde su layout. También asigna encargados (`cafe_managers`): una cuenta aprobada que edita la ficha de su cafetería, sin publicarla ni ocultarla. Con el nivel que incluye equipo, el titular (`added_by` nulo) agrega a otras personas por correo. `getCafeRole()` dice con qué permiso se abre una ficha.
- `cafes`: datos, horarios, atributos, publicar/ocultar, importador JSON. Qué le falta a una ficha se define solo en `domain/profile.ts` (`PROFILE_GAPS`): lo usan la ficha, la lista y el panel.
- `cafe-style`: logotipo, color, sello, frase y destacados de la ficha pública. Se guardan en `cafe_styles.style` (jsonb): una opción nueva va en `domain/style.ts` con su valor normal, sin migración. La página Pro (`style.page`, `domain/page.ts`) es una plantilla (`directory/ui/profile-hero.tsx`) y bloques en orden: uno nuevo se agrega en `PAGE_BLOCKS` y se dibuja en `cafe-profile.tsx`; calificación, estado y cómo llegar no se pueden ocultar. El color cambia `forest` y `leaf` dentro de `[data-cafe-color]` (`globals.css`).
- `plans`: niveles de las cafeterías (Básico, Plus, Pro). El administrador los asigna en la ficha y decide qué incluye cada uno en `/diario/admin/niveles`; no hay cobro en línea. Lo que un nivel no incluye no se muestra (`limitToPlan`), pero se conserva. Algo nuevo que dependa del nivel es una clave en `PLAN_FEATURES`: se revisa con `includes(planOf(...))` y, en SQL, con `cafe_has_feature()`. Pro va primero en las promociones, siempre con la etiqueta "Destacado"; el nivel nunca cambia calificaciones ni el orden del directorio.
- `menu`: productos, precios por presentación con historial, importador JSON.
- `photos`: se comprimen en el celular y suben directo a Storage. Las de una visita son privadas hasta que su dueño las comparte y el administrador las publica en la ficha (`share_status`).
- `happenings`: eventos, promos y temporada.
- `journal`: visitas, calificaciones, catas y la cola sin señal (`offline/`). El diario tiene calendario y pasaporte; los sellos y la racha se calculan de las visitas y no se guardan. Una visita nueva se captura por pasos; al editar, todo junto. Las visitas son privadas; lo único público es el promedio por cafetería (`cafe_ratings()`), a partir de 3 personas y sin decir quién.
- `badges`: insignias del diario, que el administrador crea, ilustra, programa por fechas o retira. La regla y la apariencia son jsonb (`badges.rule`, `badges.look`): una forma nueva de contar o de filtrar va en `domain/badges.ts`, sin migración. `loadMyBadges()` guarda en `badge_awards` lo que se cumple al abrir el diario o registrar una visita; lo ganado se queda para siempre y es privado.
- `admin`: lee el catálogo completo (con lo oculto) para el panel y para la lista de cafeterías con lo que le falta a cada una (`/diario/cafeterias?falta=horario`). Sus páginas revisan `isAdmin()`.
- `catalogs`: edita desde el panel los datos de referencia (características, categorías del menú, tipos de evento, aspectos y estados de ánimo de las visitas): alta, orden y borrado.
- `posts`: imágenes y texto para Instagram de una cafetería, un anuncio (promo, horario especial, menú o aviso) o una lista con filtros predefinidos (`domain/lists.ts`; nunca SQL desde la pantalla), y el letrero con el QR de cada ficha (`shared/lib/qr.ts`). Se dibujan en un canvas del celular; no guardan nada. Con `brand` salen con el logotipo, el color y el Instagram de la cafetería (`/diario/cafeterias/[id]/posts`, para encargados).
- `loyalty`: tarjeta de cliente frecuente. La cafetería define diseño, visitas y premios; el cliente enseña un código de 5 minutos y el mostrador pone el sello.
- `stats`: visitas a la ficha y toques en "Cómo llegar" y contacto, en totales por día y sin datos de quien visita. `trackCafe()` avisa a `/api/estadisticas`; se cuenta para todas las cafeterías, pero cada una lo ve solo si su nivel lo incluye.
- `directory`: solo lectura; junta el catálogo publicado y filtra, busca y ordena en el navegador.

Compartido: `src/shared/lib/` (Supabase, errores, acciones, fechas, geo, mapa) y `src/shared/ui/` (`PageShell`, `Card`, `Section`, `Sheet`, `SheetRow`, `SheetFlow`, `ToastProvider`, `Segmented`, `Switch`, `PanelLink`, `ShowMoreList`, `MoveButton`, campos en `form.tsx`, íconos; `NamedIcon` pinta los que se eligen en Catálogos).

## Anatomía de un módulo

```
domain/     Reglas y esquemas zod. Puro: sin React, Next ni Supabase. Aquí van las pruebas.
data/       Interfaz del repositorio + implementación Supabase*. index.ts da la fábrica get*Repository().
actions/    Server Actions ("use server").
ui/         Componentes.
index.ts    API pública    ·    server.ts    API solo para el servidor
```

Desde fuera se importa solo `@/modules/<m>`, `@/modules/<m>/server` o `@/modules/<m>/domain` (ESLint lo exige). Dentro del módulo, rutas relativas. Las páginas de `src/app/` solo cargan datos y componen módulos.

## Patrones que hay que seguir

**Escribir datos (Server Action):** valida con zod, envuelve en `runAction` (revisa la sesión y traduce errores) y devuelve `ActionResult`. Si cambia algo visible en el directorio, llama `invalidateDirectory()`; para actualizar la pantalla actual, `refresh()`. En el cliente se usa `useActionFeedback`. Ejemplo: `src/modules/happenings/actions/happening-actions.ts`.

**Leer datos:** en un Server Component dentro de `<Suspense>`, con `loadOrError(...)` y `<LoadError>`. Los repositorios lanzan `RepositoryError` mediante `toRepositoryError`.

**Caché (Cache Components activo en `next.config.ts`):**
- Lo que depende de la petición (cookies, hora actual) va dentro de `<Suspense>`; antes de `new Date()` en el servidor, `await connection()`.
- No lances errores esperados dentro de `"use cache"`: pierden su clase y tumban la página en producción. Devuélvelos como dato y relánzalos afuera, como en `src/modules/directory/data/index.ts`.
- Dentro de `"use cache"` usa `createPublicClient()` (sin cookies), nunca el cliente de sesión.
- Tras un cambio, la primera visita al directorio puede ver todavía lo anterior: es a propósito (`revalidateTag(..., "max")`).

**Fechas y horarios:** todo se evalúa en `APP_TIME_ZONE` (`America/Matamoros`), con `toLocalMoment` y `src/shared/lib/datetime.ts`; no uses la zona del servidor. Días: 0 = domingo. Un turno con cierre menor o igual a la apertura termina al día siguiente. "Abierto ahora" y la vigencia de promos se calculan en cada visita, no en caché.

**Sin señal:** `public/sw.js` está escrito a mano; sube `VERSION` cuando lo cambies. Las visitas se encolan en IndexedDB y `save_visit()` es idempotente por el id que genera el celular: conserva ese id al reintentar.

**Cliente frecuente:** las tablas `loyalty_*` están cerradas; todo pasa por funciones de la base, que revisan quién atiende (`loyalty_is_staff`) y el nivel de la cafetería. El cliente tiene una sesión anónima o de Google **sin perfil**: `getAccess()` le da `null` y no entra al diario, así que tener sesión no significa tener acceso. Cambiar premios o visitas no afecta las tarjetas empezadas.

**Posts de Instagram:** diseño "Día a día" (parecido al sitio) y "Ocasión especial" (rótulo completo), en `src/modules/posts/ui/draw/`. `theme.ts` repite los colores de `globals.css` porque el canvas no lee Tailwind: cámbialos en los dos lados. Las letras de `public/fonts/` solo se bajan al abrir esa pantalla.

**Mapa:** carga MapLibre siempre con `loadMapLibre()` (`src/shared/lib/map-client.ts`); sin su worker el mapa no aparece. Su contenedor se mide con `h-full w-full`: con `absolute inset-0` queda de alto 0, porque el CSS de MapLibre le gana a Tailwind. La ubicación del celular se pide siempre con `getMyLocation()` (`shared/lib/my-location.ts`). Nominatim admite máximo una consulta por segundo y prohíbe autocompletar: se busca al tocar "Buscar", no en cada tecla. El pin se acomoda en `PinEditor` (`cafes/ui/pin-editor.tsx`); la punta de `CenterPin` debe caer justo en el centro del mapa.

## Base de datos

- El esquema vive en `supabase/migrations/`. No edites una migración que ya está en `main`: crea otra `AAAAMMDDHHMMSS_nombre.sql`.
- El dueño aplica las migraciones a mano en el SQL Editor de Supabase. Si un PR trae una, dilo al inicio de la descripción: sin ella la app muestra "la base de datos no está al día".
- Cada tabla nueva lleva RLS, políticas y `grant` explícitos para `anon`/`authenticated`. Sin grants, Postgres responde 42501 antes de llegar a RLS.
- La seguridad está en RLS, no en la interfaz: el público lee solo lo publicado, `is_admin()` escribe el catálogo, `manages_cafe(id)` escribe lo de su cafetería (una tabla nueva ligada a una cafetería necesita también esa política) y cada quien ve solo sus visitas y las fotos de sus visitas, si su cuenta está aprobada (`has_access()`). `authenticated` incluye cuentas sin aprobar: una política nueva no debe confiar solo en ese rol.
- Actualiza también `src/shared/lib/supabase/database.types.ts` (`npm run db:types`, requiere el proyecto enlazado).
- Los datos de referencia van en la migración, de forma idempotente. Una característica nueva de cafetería es una fila en `attribute_definitions`, no una columna; se agrega en el panel, en Catálogos.
- `cafes.lat` y `cafes.lng` son columnas generadas; se escribe `location`.

## Diseño "Sobremesa"

- Colores, tipografías y sombras: tokens de `@theme` en `src/app/globals.css`. Úsalos (`bg-forest`, `text-ink`, `bg-card`) en vez de valores sueltos.
- `font-serif` (Fraunces) para títulos, `font-sans` (Nunito) para el cuerpo, `font-hand` (Caveat) solo para notas del diario.
- Verde `forest` para la acción principal; terracota `clay` solo para la acción especial.
- Primero celular: áreas táctiles de 44 px o más. El diseño de escritorio empieza en `lg` (1024 px).
- La edición se hace en hojas (`SheetRow` abre un `Sheet`) y el resultado se avisa con un toast. Lo que falta va en `gap` ("Falta: precio") y pone el botón; un renglón opcional vacío lleva solo la flecha. `SheetFlow` abre renglones desde otra parte o varios de corrido.

## Mantener esta guía

Si un cambio agrega un módulo, una pantalla o una regla, o deja algo de aquí desactualizado, corrígelo en el mismo PR. Que siga corta: reglas y mapa, no historial ni detalles que se ven en el código.
