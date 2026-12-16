-- Permisos de tabla para los roles de la API (anon, authenticated, service_role).
-- Los proyectos nuevos de Supabase ya no los otorgan solos a tablas creadas por
-- SQL, y sin ellos Postgres rechaza todo (42501) antes de llegar a RLS.
-- La seguridad real sigue en las políticas RLS de cada tabla.

grant usage on schema public to anon, authenticated, service_role;

grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

grant usage, select on all sequences in schema public to anon, authenticated, service_role;

grant execute on all functions in schema public to anon, authenticated, service_role;

-- Para que las tablas de migraciones futuras ya nazcan con estos permisos.
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
