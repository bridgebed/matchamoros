@AGENTS.md

# Matchamoros: guía para trabajar en el código

PWA de cultura de café en Matamoros con dos partes: un **diario privado** (`/diario`: cada quien ve solo el suyo; el administrador edita todas las cafeterías y cada encargado, solo la suya) y un **directorio público** de cafeterías. Lo que se captura en el diario alimenta el directorio. Se usa sobre todo en el celular y debe costar $0 (planes gratuitos).

Esta guía trae lo general. El detalle de cada tema está en `.claude/rules/` y Claude Code lo carga solo al abrir los archivos de ese tema; si vas a planear un cambio antes de abrirlos, lee la regla primero. La puesta en marcha (Supabase, Vercel, correo) está en `README.md`.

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

El CI corre los cuatro últimos en cada PR, y además `npm run test:db`: aplica las migraciones en un Postgres vacío y revisa los permisos. `build` necesita `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; sirven valores de ejemplo (ver `.github/workflows/ci.yml`), no se conecta a la base.

Para iterar basta con lint, typecheck y las pruebas del módulo que tocaste; corre todo antes de abrir el PR.

## Dónde está cada cosa

| Pantalla | Ruta en `src/app/` | Módulo |
| --- | --- | --- |
| Descubrir (inicio) | `(public)/` | `directory` |
| Directorio: lista, mapa, filtros | `directorio/` | `directory`, `suggestions` |
| Ficha pública | `c/[slug]/` | `directory`, `cafe-style`, `suggestions` |
| Diario y visitas | `diario/`, `diario/visitas/` | `journal`, `badges` |
| Lista, alta e importación de cafeterías | `diario/cafeterias/(catalogo)/` | `cafes`, `admin` |
| Ficha para editar | `diario/cafeterias/[id]/` | `cafes` y casi todos los demás |
| Posts con la marca de la cafetería | `diario/cafeterias/[id]/posts/` | `posts` |
| Cliente frecuente: diseño y mostrador | `diario/cafeterias/[id]/cliente-frecuente/` | `loyalty` |
| Cliente frecuente: tarjetas del cliente | `tarjetas/` | `loyalty` |
| Panel de administración | `diario/admin/` | `admin` |
| Secciones del panel | `diario/admin/{estadisticas,posts,niveles,catalogos,insignias,usuarios,fotos,sugerencias}/` | `stats`, `posts`, `plans`, `catalogs`, `badges`, `users`, `photos`, `suggestions` |
| Entrar, solicitar acceso y cuenta | `login/`, `auth/`, `diario/cuenta/` | `auth` |

Módulos en `src/modules/`:

- `auth`: entrar, solicitar acceso, contraseña.
- `users`: aprobar cuentas y asignar encargados a las cafeterías.
- `cafes`: datos, horarios, días especiales, atributos, publicar/ocultar, importador JSON.
- `brands`: marcas que ligan las sucursales de una misma cafetería, y copiar datos de una a otra.
- `cafe-style`: logotipo, color, frase y página personalizada de la ficha.
- `plans`: niveles Básico, Plus y Pro, y qué incluye cada uno.
- `menu`: productos, precios por presentación con historial, importador JSON.
- `photos`: fotos de fichas y visitas, y las que comparten los usuarios.
- `happenings`: eventos, promos y temporada.
- `journal`: visitas, calificaciones, catas, pasaporte y la cola sin señal.
- `badges`: insignias del diario.
- `loyalty`: tarjeta de cliente frecuente.
- `posts`: imágenes para Instagram y letrero con QR.
- `stats`: visitas y toques en cada ficha, comparación entre cafeterías y lo que se busca.
- `suggestions`: cambios a una ficha y cafeterías nuevas que sugiere la gente, y su revisión.
- `admin`: totales del panel y lista de cafeterías con lo que les falta.
- `catalogs`: edición de los datos de referencia.
- `directory`: solo lectura; junta el catálogo publicado y filtra, busca y ordena en el navegador.

Compartido: `src/shared/lib/` (Supabase, errores, acciones, fechas, geo, mapa) y `src/shared/ui/` (`PageShell`, `Card`, `Section`, `Sheet`, `SheetRow`, `SheetFlow`, `ToastProvider`, `Segmented`, `Switch`, `AppLink` (en vez de `next/link`), `PanelLink`, `Photo`, `Skeleton`, `ShowMoreList`, `MoveButton`, campos en `form.tsx`, íconos; `NamedIcon` pinta los que se eligen en Catálogos).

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

**Escribir datos (Server Action):** valida con zod, envuelve en `runAction` (revisa la sesión y traduce errores) y devuelve `ActionResult`. Si cambia algo visible en el directorio, llama `invalidateDirectory()`; para actualizar la pantalla actual, `refresh()`. Si la acción cambia algo de una cafetería, `runCafeAction` ya hace todo eso. En el cliente se usa `useActionFeedback`. Ejemplo: `src/modules/happenings/actions/happening-actions.ts`.

**Leer datos:** en un Server Component dentro de `<Suspense>`, con `loadOrError(...)` y `<LoadError>`. Los repositorios lanzan `RepositoryError` mediante `toRepositoryError`.

**Caché (Cache Components activo en `next.config.ts`):**
- Lo que depende de la petición (cookies, hora actual) va dentro de `<Suspense>`; antes de `new Date()` en el servidor, `await connection()`.
- Para que una pestaña abra al instante, su contenido debe salir de la caché: si solo falta la hora, pasa la promesa sin `await` (`serverNow()`) y léela en el cliente con `useNow`, como en `src/app/directorio/page.tsx`.
- No lances errores esperados dentro de `"use cache"`: pierden su clase y tumban la página en producción. Devuélvelos como dato y relánzalos afuera, como en `src/modules/directory/data/index.ts`.
- Dentro de `"use cache"` usa `createPublicClient()` (sin cookies), nunca el cliente de sesión.
- Tras un cambio, la primera visita al directorio puede ver todavía lo anterior: es a propósito (`revalidateTag(..., "max")`).

**Fechas y horarios:** todo se evalúa en `APP_TIME_ZONE` (`America/Matamoros`), con `toLocalMoment` y `src/shared/lib/datetime.ts`; no uses la zona del servidor. "Hoy" es `toLocalMoment(new Date(), APP_TIME_ZONE).date`, nunca `new Date().toISOString().slice(0, 10)`: en UTC el día cambia por la tarde en Matamoros. Días: 0 = domingo. Un turno con cierre menor o igual a la apertura termina al día siguiente. "Abierto ahora" y la vigencia de promos y de productos de temporada (`isInSeason`, en `@/modules/menu/domain`) se calculan en cada visita, no en caché.

**Permisos:** la seguridad está en RLS, no en la interfaz. Hay administrador, encargado de una cafetería, usuario aprobado, cuenta pendiente y cliente con tarjeta: tener sesión no significa tener acceso. Usa `getAccess()`, `getCafeRole()` e `isAdmin()` solo para decidir qué mostrar.

**Migraciones:** el esquema vive en `supabase/migrations/` y el dueño las aplica a mano, muchas veces después de mezclar el PR.
- Si un PR trae una, dilo al inicio de la descripción, con el nombre del archivo.
- El sitio público debe seguir cargando aunque falte: revisa el error con `isMissingTable` o `isMissingFunction` y muestra la página sin esa parte.

**Datos antes que código:** una característica de cafetería, un tipo de evento o un estado de ánimo es una fila que se agrega en Catálogos, no una columna ni una constante.

## Mantener esta guía

Si un cambio deja algo desactualizado aquí o en `.claude/rules/`, corrígelo en el mismo PR.
- Aquí va solo lo que sirve en casi cualquier tarea: un módulo nuevo es un renglón. Menos de 150 líneas.
- El detalle de un tema va en su archivo de `.claude/rules/`, con `paths` que apunten a los archivos donde importa.
- Escribe reglas y trampas que no se ven en el código, no historial ni descripciones de lo que ya se lee ahí.
