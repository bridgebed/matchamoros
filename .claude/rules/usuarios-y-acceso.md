---
paths:
  - "src/modules/users/**"
  - "src/modules/auth/**"
  - "src/shared/lib/actions.ts"
  - "src/proxy.ts"
  - "src/app/login/**"
  - "src/app/auth/**"
  - "src/app/diario/admin/usuarios/**"
  - "src/app/diario/cafeterias/**"
---

# Usuarios y acceso

- Se entra con correo y contraseña, con código por correo como respaldo. Solicitar acceso crea la cuenta, que nace pendiente; la base acepta hasta 20 solicitudes sin revisar.
- `getAccess()` (`src/shared/lib/actions.ts`) dice si la sesión es `admin`, `member`, `pending` o `blocked`; da `null` sin sesión o con sesión de cliente sin perfil. Tener sesión no significa tener acceso.
- `AccessGuard` protege secciones desde su layout, dentro de su propio `<Suspense>`. Solo evita mostrar la pantalla: los datos los cuida RLS.
- **Encargados** (`cafe_managers`): cuentas aprobadas que editan la ficha de su cafetería, sin publicarla ni ocultarla. `getCafeRole()` dice con qué permiso se abre una ficha.
- Con el nivel que incluye equipo, el titular (`added_by` nulo) agrega a otras personas por correo.
- En `diario/cafeterias/`, la ficha `[id]` la abren el administrador y los encargados; lo que está en `(catalogo)/`, solo el administrador.
