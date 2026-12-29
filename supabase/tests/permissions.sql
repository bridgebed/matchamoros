-- Quién puede ver y cambiar qué. Al agregar una tabla o una función, agrega aquí sus pruebas.
\o /dev/null

-- Reglas para todo el esquema ---------------------------------------------------------
select tests.expect('todas las tablas tienen RLS', (
  select string_agg(c.relname, ', ' order by c.relname) from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and not c.relrowsecurity
), null);

select tests.expect('las vistas respetan RLS (security_invoker)', (
  select string_agg(c.relname, ', ' order by c.relname) from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind = 'v'
    and not coalesce('security_invoker=true' = any (c.reloptions), false)
), null);

select tests.expect('el público no escribe en ninguna tabla', (
  select string_agg(c.relname, ', ' order by c.relname) from pg_class c
  where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v')
    and has_table_privilege('anon', c.oid, 'insert, update, delete, truncate')
), null);

select tests.expect('las funciones security definer fijan su search_path', (
  select string_agg(p.proname, ', ' order by p.proname) from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.prosecdef
    and not coalesce(p.proconfig::text like '%search_path=%', false)
), null);

-- Una función security definer se salta RLS y nace abierta para todos. Si es a propósito,
-- agrégala a su lista; si no, ciérrala en su migración con revoke execute.
select tests.expect('funciones security definer abiertas al público', (
  select string_agg(p.proname, ' ' order by p.proname collate "C") from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.prosecdef and has_function_privilege('anon', p.oid, 'execute')
), 'cafe_has_feature cafe_is_visible cafe_ratings handle_new_user is_admin list_loyalty_programs manages_cafe'
  ' manages_cafe_file my_access owns_visit owns_visit_file requests_open suggest_cafe suggest_change track_cafe_event track_search');

select tests.expect('funciones security definer abiertas solo con sesión', (
  select string_agg(p.proname, ' ' order by p.proname collate "C") from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.prosecdef
    and has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')
), 'add_cafe_member cafe_team claim_loyalty_transfer delete_requests give_loyalty_stamp is_shared_visit_file join_loyalty leads_cafe'
  ' list_shared_photos list_users loyalty_customer loyalty_desk my_loyalty my_loyalty_code'
  ' owns_public_copy redeem_loyalty_reward remove_cafe_member review_photo save_loyalty_program set_cafe_manager set_user_access start_loyalty_transfer undo_loyalty_stamp');

-- Personas y datos --------------------------------------------------------------------
-- La cafetería Uno está publicada, en nivel Pro y a cargo del encargado; Dos está oculta y es de otro.
insert into tests.people (name, is_anonymous) values
  ('admin', false), ('usuario', false), ('otro usuario', false), ('pendiente', false), ('bloqueado', false),
  ('encargado', false), ('ayudante', false), ('encargado de Dos', false), ('cliente', true);
-- Pide ser administrador y ya aprobado desde el registro: la base debe ignorarlo.
insert into auth.users (id, email, is_anonymous, raw_user_meta_data)
select id, replace(name, ' ', '.') || '@prueba.mx', is_anonymous, '{"is_admin":true,"status":"approved"}' from tests.people;

select tests.expect('una cuenta nueva nace pendiente y sin ser administrador',
  (select string_agg(distinct status || ' ' || is_admin, ', ') from public.profiles), 'pending false');
select tests.expect('un cliente con tarjeta no tiene perfil del diario',
  (select count(*)::text from public.profiles where id = tests.id('cliente')), '0');

update public.profiles set status = 'approved' where id <> tests.id('pendiente');
update public.profiles set status = 'blocked' where id = tests.id('bloqueado');
update public.profiles set is_admin = true where id = tests.id('admin');

create function tests.cafe(p_slug text) returns uuid language sql stable security definer
as $$ select id from public.cafes where slug = p_slug $$;
insert into public.cafes (slug, name, location, is_published) values
  ('uno', 'Uno', 'SRID=4326;POINT(-97.5 25.87)', true), ('dos', 'Dos', 'SRID=4326;POINT(-97.5 25.87)', false);
insert into public.cafe_plans (cafe_id, plan_key) values (tests.cafe('uno'), 'pro');
insert into public.cafe_managers (cafe_id, user_id, added_by) values
  (tests.cafe('uno'), tests.id('encargado'), null),
  (tests.cafe('uno'), tests.id('ayudante'), tests.id('encargado')),
  (tests.cafe('dos'), tests.id('encargado de Dos'), null);
insert into public.menu_items (cafe_id, category_key, name) select id, 'espresso', 'Latte' from public.cafes;
insert into public.menu_item_prices (menu_item_id, price_mxn) select id, 60 from public.menu_items;
insert into public.cafe_hours (cafe_id, weekday, opens_at, closes_at) select id, 1, '08:00', '20:00' from public.cafes;
insert into public.cafe_special_days (cafe_id, on_date) select id, '2030-01-01' from public.cafes;
insert into public.cafe_attributes (cafe_id, attribute_key, value) select id, 'wifi', 'true' from public.cafes;
insert into public.cafe_styles (cafe_id) select id from public.cafes;
insert into public.cafe_stats (cafe_id, on_date, event) select id, '2026-12-01', 'view' from public.cafes;
insert into public.happenings (cafe_id, kind, title, starts_on) select id, 'promo', '2x1', '2026-12-01' from public.cafes;
insert into public.visits (user_id, cafe_id, notes) select tests.id(p), tests.cafe('uno'), 'privado' from unnest(array['usuario', 'otro usuario']) p;
insert into public.visit_ratings (visit_id, dimension_key, score) select id, 'ambiente', 5 from public.visits;
insert into public.tastings (visit_id, free_name, score) select id, 'Latte', 5 from public.visits;
insert into public.badge_awards (user_id, badge_id, earned_on) select tests.id('usuario'), id, '2026-12-01' from public.badges limit 1;
insert into public.photos (owner_type, owner_id, storage_path) select 'cafe', id, 'cafe/' || id || '/a.webp' from public.cafes;
insert into public.photos (owner_type, owner_id, storage_path) select 'visit', id, 'visit/' || id || '/a.webp' from public.visits;
insert into storage.objects (bucket_id, name)
  select case owner_type when 'visit' then 'visit-photos' else 'cafe-photos' end, storage_path from public.photos;

grant usage on schema tests to anon, authenticated;
grant select on tests.people to anon, authenticated;

-- Catálogo: el público lee solo lo publicado ----------------------------------------------
select tests.rows(who, 've solo lo publicado de ' || t, format('select * from public.%I', t), 1)
from unnest(array['público', 'cliente', 'pendiente', 'usuario']) who,
  unnest(array['cafes', 'cafe_hours', 'cafe_special_days', 'cafe_attributes', 'cafe_styles', 'menu_items', 'menu_item_prices', 'menu_item_current_prices', 'happenings']) t;
select tests.rows('admin', 've también lo oculto de ' || t, format('select * from public.%I', t), 2)
from unnest(array['cafes', 'cafe_hours', 'menu_items', 'menu_item_prices', 'happenings', 'cafe_stats']) t;

-- Editar una ficha: solo el administrador y quien está a cargo ------------------------------
-- Sin permiso, RLS no da error: el cambio simplemente no toca ninguna fila.
select tests.rows(who, 'cambios en Uno', $q$update public.cafes set description = 'x' where id = tests.cafe('uno')$q$, wanted)
from (values ('admin', 1), ('encargado', 1), ('ayudante', 1), ('encargado de Dos', 0), ('usuario', 0), ('pendiente', 0), ('cliente', 0)) v (who, wanted);
select tests.denied('público', 'no edita cafeterías', 'update public.cafes set description = null');

select tests.rows(who, 'borrar de ' || t || ' solo toca lo suyo', format('delete from public.%I', t), wanted)
from (values ('admin', 2), ('encargado', 1), ('ayudante', 1), ('usuario', 0), ('pendiente', 0), ('cliente', 0)) v (who, wanted),
  unnest(array['cafe_hours', 'cafe_special_days', 'cafe_attributes', 'cafe_styles', 'menu_items', 'menu_item_prices', 'happenings']) t;

select tests.denied(who, 'no agrega productos a Dos', $q$insert into public.menu_items (cafe_id, category_key, name) values (tests.cafe('dos'), 'espresso', 'x')$q$)
from unnest(array['encargado', 'usuario', 'pendiente', 'cliente']) who;
select tests.rows('encargado', 'agrega productos a Uno', $q$insert into public.menu_items (cafe_id, category_key, name) values (tests.cafe('uno'), 'espresso', 'x')$q$, 1);
select tests.denied('encargado', 'no se lleva su producto a otra cafetería', $q$update public.menu_items set cafe_id = tests.cafe('dos') where cafe_id = tests.cafe('uno')$q$);
select tests.denied(who, 'no publica ni oculta su cafetería', $q$update public.cafes set is_published = false where id = tests.cafe('uno')$q$)
from unnest(array['encargado', 'ayudante']) who;
select tests.denied(who, 'no crea cafeterías', $q$insert into public.cafes (slug, name, location) values ('x', 'x', 'SRID=4326;POINT(0 0)')$q$)
from unnest(array['encargado', 'usuario', 'pendiente', 'cliente', 'público']) who;
select tests.rows('encargado', 'no borra su cafetería', 'delete from public.cafes', 0);

-- Guardar el menú: varios productos con sus precios, todos o ninguno ---------------------------
create function tests.item(p_cafe text, p_changes jsonb) returns jsonb language sql stable security definer
as $$
  select jsonb_build_object('id', id, 'name', name, 'category_key', 'espresso', 'tags', '[]'::jsonb, 'is_available', true,
    'prices', '[{"size_label":"Único","price_mxn":60}]'::jsonb) || p_changes
  from public.menu_items where cafe_id = tests.cafe(p_cafe)
$$;
create function tests.save_menu(p_cafe text, variadic p_items jsonb[]) returns text language sql
as $$ select format('select public.save_menu_items(%L, %L);', tests.cafe(p_cafe), to_jsonb(p_items)) $$;

select tests.rows(who, 'guarda un producto nuevo y cambia otro', tests.save_menu('uno', tests.item('uno', '{"name":"Latte doble"}'), tests.item('uno', '{"id":null,"name":"Moka"}'))
  || $q$select 1 from public.menu_items i join public.menu_item_prices p on p.menu_item_id = i.id where i.name in ('Latte doble', 'Moka') and price_mxn = 60$q$, 2)
from unnest(array['admin', 'encargado', 'ayudante']) who;
select tests.denied(who, 'no agrega productos a Uno con save_menu_items', tests.save_menu('uno', tests.item('uno', '{"id":null}')))
from unnest(array['encargado de Dos', 'usuario', 'pendiente', 'cliente', 'público']) who;
select tests.denied('usuario', 'no cambia productos con save_menu_items', tests.save_menu('uno', tests.item('uno', '{}')), 'P0001');
select tests.denied('encargado', 'no cambia productos de otra cafetería', tests.save_menu('uno', tests.item('dos', '{}')), 'P0001');
-- El bloque atrapa el error, como quien vuelve a cargar la página después de una importación fallida.
select tests.rows('encargado', 'si un producto falla no se guarda ninguno', format('do $x$ begin %s exception when check_violation then null; end $x$;',
    replace(tests.save_menu('uno', tests.item('uno', '{"id":null,"name":"Moka"}'), tests.item('uno', '{"id":null,"prices":[{"size_label":"Único","price_mxn":-1}]}')), 'select public', 'perform public'))
  || $q$select 1 from public.menu_items where name = 'Moka'$q$, 0);
select tests.rows('encargado', 'precios: ' || label, tests.save_menu('uno', tests.item('uno', jsonb_build_object('prices', prices)))
  || 'select 1 from public.menu_item_prices p join public.menu_items i on i.id = p.menu_item_id where i.cafe_id = tests.cafe(''uno'')', wanted)
from (values
  ('uno igual no agrega historial', '[{"size_label":"Único","price_mxn":60}]'::jsonb, 1),
  ('uno distinto agrega historial', '[{"size_label":"Único","price_mxn":65}]', 2),
  ('la presentación que falta se quita', '[{"size_label":"Chico","price_mxn":50},{"size_label":"Grande","price_mxn":70}]', 2),
  ('sin precios se quitan todas', '[]', 0)
) v (label, prices, wanted);

-- Datos de referencia, niveles e insignias: solo el administrador ---------------------------
select tests.rows(who, 'no cambia ' || t, format('update public.%I set sort_order = 1', t), 0)
from unnest(array['encargado', 'usuario', 'pendiente', 'cliente']) who,
  unnest(array['attribute_definitions', 'menu_categories', 'happening_kinds', 'moods', 'rating_dimensions', 'plans', 'badges']) t;
select tests.rows('admin', 'cambia los niveles', 'update public.plans set sort_order = sort_order', 3);
select tests.rows('encargado', 'no cambia su nivel', $q$update public.cafe_plans set plan_key = 'basico'$q$, 0);
select tests.denied('encargado de Dos', 'no se asigna un nivel', $q$insert into public.cafe_plans values (tests.cafe('dos'), 'pro')$q$);

-- Marcas: solo el administrador liga sucursales --------------------------------------------------
create function tests.link(p_cafe text, p_other text) returns text language sql stable
as $$ select format('select public.link_cafes(%L, %L, %L);', tests.cafe(p_cafe), tests.cafe(p_other), 'Marca') $$;
select tests.denied(who, 'no usa ' || q, q)
from unnest(array['encargado', 'usuario', 'pendiente', 'cliente', 'público']) who,
  unnest(array[tests.link('uno', 'dos'), $q$select public.unlink_cafe(tests.cafe('uno'))$q$, $q$insert into public.brands (name) values ('x')$q$]) q;
select tests.rows('admin', 'liga dos cafeterías', tests.link('uno', 'dos') || 'select * from public.cafe_brands', 2);
select tests.denied('admin', 'no liga una cafetería consigo misma', tests.link('uno', 'uno'), 'P0001');
select tests.rows('admin', 'ligar dos veces no repite la marca', tests.link('uno', 'dos') || tests.link('dos', 'uno') || 'select * from public.brands', 1);
select tests.rows('admin', 'al separar una de dos se borra la marca',
  tests.link('uno', 'dos') || $q$select public.unlink_cafe(tests.cafe('dos')); select 1 from public.brands union all select 1 from public.cafe_brands$q$, 0);
select tests.rows('admin', 'al ligar dos marcas quedan todas en una', $q$
  insert into public.cafes (slug, name, location) select s, s, 'SRID=4326;POINT(0 0)' from unnest(array['tres', 'cuatro']) s;$q$
  || format('select public.link_cafes(%L, (select id from public.cafes where slug = ''tres''), ''A'');', tests.cafe('uno'))
  || format('select public.link_cafes(%L, (select id from public.cafes where slug = ''cuatro''), ''B'');', tests.cafe('dos'))
  || tests.link('uno', 'dos') || 'select 1 from public.cafe_brands cb join public.brands b on b.id = cb.brand_id where b.name = ''A''', 4);
insert into public.brands (name) values ('Marca'), ('Oculta');
insert into public.cafe_brands (cafe_id, brand_id) select tests.cafe('uno'), id from public.brands where name = 'Marca';
insert into public.cafe_brands (cafe_id, brand_id) select tests.cafe('dos'), id from public.brands where name = 'Oculta';
select tests.rows(who, 've solo marcas de lo publicado en ' || t, format('select * from public.%I', t), 1)
from unnest(array['público', 'cliente', 'usuario', 'encargado']) who, unnest(array['brands', 'cafe_brands']) t;
select tests.rows(who, 'no cambia ' || t, format('delete from public.%I', t), 0)
from unnest(array['usuario', 'encargado', 'cliente']) who, unnest(array['brands', 'cafe_brands']) t;

-- Diario: privado hasta para el administrador ----------------------------------------------
select tests.rows(who, 've de ' || t || ' solo lo suyo', format('select * from public.%I', t), wanted)
from (values ('usuario', 1), ('otro usuario', 1), ('admin', 0), ('encargado', 0), ('pendiente', 0), ('bloqueado', 0), ('cliente', 0), ('público', 0)) v (who, wanted),
  unnest(array['visits', 'visit_ratings', 'tastings']) t;
select tests.rows('usuario', 'borra solo sus visitas', 'delete from public.visits', 1);
select tests.rows('usuario', 'registra una visita', $q$insert into public.visits (cafe_id) values (tests.cafe('uno'))$q$, 1);
select tests.denied(who, 'no registra visitas', $q$insert into public.visits (cafe_id) values (tests.cafe('uno'))$q$)
from unnest(array['pendiente', 'bloqueado', 'cliente', 'público']) who;
select tests.denied('usuario', 'no registra visitas a nombre de otro', $q$insert into public.visits (user_id, cafe_id) values (tests.id('otro usuario'), tests.cafe('uno'))$q$);
select tests.rows(who, 've solo sus insignias ganadas', 'select * from public.badge_awards', wanted)
from (values ('usuario', 1), ('otro usuario', 0), ('admin', 0)) v (who, wanted);
-- Con dos personas todavía no hay promedio público: se podría deducir qué puso cada quien.
select tests.rows('público', 'no hay promedio con menos de 3 personas', 'select * from public.cafe_ratings()', 0);

-- Una cuenta bloqueada pierde lo que tenía, aunque sus visitas sigan guardadas.
update public.profiles set status = 'blocked' where id in (tests.id('otro usuario'), tests.id('encargado de Dos'));
select tests.rows('otro usuario', 'bloqueado ya no ve sus visitas', 'select * from public.visits', 0);
select tests.rows('encargado de Dos', 'bloqueado ya no edita su cafetería', $q$update public.cafes set description = 'x'$q$, 0);
update public.profiles set status = 'approved' where id in (tests.id('otro usuario'), tests.id('encargado de Dos'));

-- Fotos ------------------------------------------------------------------------------------
select tests.rows(who, 'fotos que ve', 'select * from public.photos', wanted)
from (values ('público', 1), ('usuario', 2), ('encargado', 1), ('encargado de Dos', 2), ('admin', 2)) v (who, wanted);
select tests.denied('usuario', 'no publica su propia foto en la ficha', $q$update public.photos set share_status = 'published' where owner_type = 'visit'$q$);
select tests.rows('usuario', 'ofrece su foto para la ficha', $q$update public.photos set share_status = 'proposed' where owner_type = 'visit'$q$, 1);
select tests.denied(who, 'no revisa fotos compartidas', 'select * from public.list_shared_photos()')
from unnest(array['usuario', 'encargado', 'público']) who;
select tests.rows(who, 'archivos que puede borrar', 'delete from storage.objects', wanted)
from (values ('usuario', 1), ('encargado', 1), ('pendiente', 0), ('cliente', 0), ('público', 0)) v (who, wanted);
select tests.denied('encargado', 'no sube archivos a otra cafetería', $q$insert into storage.objects (bucket_id, name) values ('cafe-photos', 'cafe/' || tests.cafe('dos') || '/x.webp')$q$);
select tests.denied('usuario', 'no sube archivos a una cafetería', $q$insert into storage.objects (bucket_id, name) values ('cafe-photos', 'cafe/' || tests.cafe('uno') || '/x.webp')$q$);

-- El archivo de una visita: solo su dueño, y el administrador mientras esté compartida.
select tests.expect('el almacén de las fotos de visitas es privado', (select public::text from storage.buckets where id = 'visit-photos'), 'false');
create function tests.visit_file(p_who text) returns text language sql stable security definer
as $$ select 'visit/' || id || '/a.webp' from public.visits where user_id = tests.id(p_who) $$;
select tests.rows(who, 'archivos privados que ve', $q$select * from storage.objects where bucket_id = 'visit-photos'$q$, wanted)
from (values ('usuario', 1), ('otro usuario', 1), ('admin', 0), ('encargado', 0), ('pendiente', 0), ('cliente', 0), ('público', 0)) v (who, wanted);
select tests.rows('usuario', 'guarda una foto en su visita', $q$insert into storage.objects (bucket_id, name) values ('visit-photos', tests.visit_file('usuario') || 'x')$q$, 1);
select tests.denied(who, 'no guarda fotos en una visita ajena', $q$insert into storage.objects (bucket_id, name) values ('visit-photos', tests.visit_file('usuario') || 'x')$q$)
from unnest(array['otro usuario', 'encargado', 'cliente', 'público']) who;
select tests.denied('usuario', 'no pone la ruta pública de su foto', $q$update public.photos set share_status = 'proposed', public_path = 'shared/x.webp' where owner_type = 'visit'$q$);

update public.photos set share_status = 'proposed' where storage_path = tests.visit_file('usuario');
select tests.rows(who, 'archivos privados que ve, con uno compartido', $q$select * from storage.objects where bucket_id = 'visit-photos'$q$, wanted)
from (values ('usuario', 1), ('otro usuario', 1), ('admin', 1), ('encargado', 0), ('público', 0)) v (who, wanted);
insert into storage.objects (bucket_id, name) values ('cafe-photos', 'shared/x.webp');
-- Como administrador, para que el trigger acepte publicar.
select set_config('request.jwt.claims', jsonb_build_object('sub', tests.id('admin'))::text, false);
select public.review_photo((select id from public.photos where storage_path = tests.visit_file('usuario')), true, 'shared/x.webp');
select set_config('request.jwt.claims', '', false);
select tests.rows(who, 'borra la copia pública', $q$delete from storage.objects where name = 'shared/x.webp'$q$, wanted)
from (values ('usuario', 1), ('admin', 1), ('otro usuario', 0), ('encargado', 0), ('público', 0)) v (who, wanted);
update public.photos set share_status = 'private' where storage_path = tests.visit_file('usuario');
select tests.expect('al dejar de compartir se olvida la ruta pública', (select public_path from public.photos where storage_path = tests.visit_file('usuario')), null);
delete from storage.objects where name = 'shared/x.webp';

select tests.denied('admin', 'no guarda fotos en visitas ajenas', $q$insert into storage.objects (bucket_id, name) values ('visit-photos', tests.visit_file('usuario') || 'x')$q$);
select tests.denied('encargado', 'no sube ilustraciones de insignias', $q$insert into storage.objects (bucket_id, name) values ('badges', 'x.webp')$q$);

-- Cuentas ------------------------------------------------------------------------------------
select tests.rows(who, 'perfiles que ve', 'select * from public.profiles', wanted)
from (values ('público', 0), ('cliente', 0), ('pendiente', 1), ('usuario', 1), ('encargado', 1), ('admin', 8)) v (who, wanted);
select tests.rows(who, 'no se da permisos', $q$update public.profiles set is_admin = true, status = 'approved'$q$, 0)
from unnest(array['usuario', 'pendiente', 'bloqueado', 'encargado', 'cliente']) who;
select tests.denied(who, 'no usa ' || q, 'select ' || q)
from unnest(array['usuario', 'encargado', 'pendiente', 'cliente', 'público']) who,
  unnest(array[
    'public.list_users()',
    $q$public.set_user_access(tests.id('pendiente'), 'approved')$q$,
    $q$public.delete_requests(array[tests.id('pendiente')])$q$,
    $q$public.set_cafe_manager(tests.cafe('uno'), tests.id('usuario'), true)$q$,
    $q$public.review_photo(gen_random_uuid(), true)$q$
  ]) q;
select tests.rows('admin', 've a los usuarios', 'select * from public.list_users()', 8);

-- Equipo y estadísticas de la cafetería ---------------------------------------------------------
select tests.rows(who, 'equipo que ve', $q$select * from public.cafe_team(tests.cafe('uno'))$q$, wanted)
from (values ('encargado', 2), ('ayudante', 0), ('encargado de Dos', 0), ('usuario', 0)) v (who, wanted);
select tests.denied(who, 'no agrega gente al equipo', $q$select public.add_cafe_member(tests.cafe('uno'), 'usuario@prueba.mx')$q$)
from unnest(array['ayudante', 'encargado de Dos', 'usuario']) who;
select tests.denied('encargado', 'no se asigna otra cafetería', $q$insert into public.cafe_managers (cafe_id, user_id) values (tests.cafe('dos'), tests.id('encargado'))$q$);
select tests.rows(who, 'estadísticas que ve', 'select * from public.cafe_stats', wanted)
from (values ('encargado', 1), ('encargado de Dos', 0), ('usuario', 0)) v (who, wanted);
select tests.denied('encargado', 'no infla sus estadísticas', 'update public.cafe_stats set total = 999');

-- Búsquedas: cualquiera suma, nadie más que el administrador las lee ------------------------------
insert into public.search_stats (on_date, event, term) values (current_date - 5, 'empty', 'chai');
select tests.rows(who, 'búsquedas que ve', 'select * from public.search_stats', wanted)
from (values ('admin', 1), ('encargado', 0), ('usuario', 0), ('pendiente', 0), ('cliente', 0)) v (who, wanted);
select tests.denied('público', 'no lee las búsquedas', 'select * from public.search_stats');
select tests.denied(who, 'no escribe búsquedas directo', $q$insert into public.search_stats (on_date, event, term) values (current_date, 'empty', 'x y z')$q$)
from unnest(array['admin', 'usuario', 'cliente', 'público']) who;

create function tests.searches() returns setof public.search_stats language sql stable security definer
as $$ select * from public.search_stats where on_date > current_date - 3 $$;
select tests.rows(who, 'su búsqueda ' || label, format('select public.track_search(%L, %L); select * from tests.searches()', event, term), wanted)
from (values
  ('público', 'cuenta', 'empty', '  Pan   de Muerto ', 1), ('usuario', 'cuenta', 'empty', 'chai', 1), ('público', 'por filtro cuenta', 'filter', 'bebida-te_matcha', 1),
  ('admin', 'no cuenta', 'empty', 'chai', 0), ('público', 'con correo no se guarda', 'empty', 'ana@correo.mx', 0),
  ('público', 'con teléfono no se guarda', 'empty', '868 123 4567', 0), ('público', 'muy larga no se guarda', 'empty', repeat('x', 41), 0),
  ('público', 'de otro tipo no se guarda', 'otro', 'chai', 0), ('público', 'vacía no se guarda', 'empty', null, 0),
  ('público', 'con un filtro inválido no se guarda', 'filter', 'hola mundo', 0)
) v (who, label, event, term, wanted);
select tests.rows('público', 'repetir una búsqueda suma en el mismo renglón',
  $q$select public.track_search('empty', 'chai'); select public.track_search('empty', 'Chai'); select * from tests.searches() where total = 2$q$, 1);
select tests.rows('público', 'no pasa de 200 textos distintos al día',
  $q$select public.track_search('empty', 'texto ' || g) from generate_series(1, 230) g; select * from tests.searches()$q$, 200);
insert into public.search_stats (on_date, event, term) values (current_date - 100, 'empty', 'viejo');
create function tests.old_searches() returns setof public.search_stats language sql stable security definer
as $$ select * from public.search_stats where term = 'viejo' $$;
select tests.rows('público', 'al contar se borra lo de hace más de 90 días', $q$select public.track_search('empty', 'chai'); select * from tests.old_searches()$q$, 0);

-- Sugerencias: cualquiera las manda, solo el administrador las lee ----------------------------------
insert into public.cafe_suggestions (cafe_id, topic, message) values (tests.cafe('uno'), 'hours', 'Abren a las 8');
select tests.rows(who, 'sugerencias que ve', 'select * from public.cafe_suggestions', wanted)
from (values ('admin', 1), ('encargado', 0), ('usuario', 0), ('pendiente', 0), ('cliente', 0)) v (who, wanted);
select tests.denied('público', 'no lee las sugerencias', 'select * from public.cafe_suggestions');
select tests.rows(who, 'sugerencias que revisa', $q$update public.cafe_suggestions set status = 'done', reviewed_at = now()$q$, wanted)
from (values ('admin', 1), ('encargado', 0), ('usuario', 0), ('cliente', 0)) v (who, wanted);
select tests.denied(who, 'no cambia lo que dice una sugerencia', $q$update public.cafe_suggestions set message = 'x'$q$)
from unnest(array['admin', 'encargado', 'público']) who;
select tests.denied(who, 'no agrega sugerencias directo', $q$insert into public.cafe_suggestions (cafe_id, topic) values (tests.cafe('uno'), 'closed')$q$)
from unnest(array['admin', 'usuario', 'cliente', 'público']) who;

create function tests.suggestions() returns setof public.cafe_suggestions language sql stable security definer
as $$ select * from public.cafe_suggestions $$;
create function tests.suggest(p_cafe text, p_topic text, p_message text) returns text language sql stable
as $$ select format('select public.suggest_change(%L, %L, %L);', tests.cafe(p_cafe), p_topic, p_message) $$;
select tests.rows(who, 'manda una sugerencia', tests.suggest('uno', 'menu', '  Ya hay matcha  ') || $q$select * from tests.suggestions() where message = 'Ya hay matcha'$q$, 1)
from unnest(array['público', 'cliente', 'usuario', 'encargado']) who;
select tests.rows('público', 'avisa que ya cerró sin escribir nada', tests.suggest('uno', 'closed', '  ') || 'select * from tests.suggestions()', 2);
select tests.rows('público', 'la misma sugerencia no se repite', tests.suggest('uno', 'hours', 'abren a las 8 ') || tests.suggest('uno', 'closed', null) || tests.suggest('uno', 'closed', null) || 'select * from tests.suggestions()', 2);
select tests.denied('público', 'no manda una sugerencia ' || label, tests.suggest(cafe, topic, message), code)
from (values
  ('a una cafetería oculta', 'dos', 'hours', 'x', 'P0001'), ('con enlace', 'uno', 'other', 'mira HTTPS://x.mx', 'P0001'),
  ('sin texto', 'uno', 'hours', ' ', '23514'), ('muy larga', 'uno', 'other', repeat('x', 301), '23514'), ('de otro tema', 'uno', 'otro', 'x', '23514')
) v (label, cafe, topic, message, code);
select tests.rows('público', 'no pasa de 10 sin revisar por cafetería',
  $q$select public.suggest_change(tests.cafe('uno'), 'other', 'texto ' || g) from generate_series(1, 15) g; select * from tests.suggestions()$q$, 10);
-- Ya revisadas: no ocupan lugar en su cafetería, pero sí en el tope del día.
insert into public.cafe_suggestions (cafe_id, topic, message, status, reviewed_at) select tests.cafe('uno'), 'other', 'r' || g, 'done', now() from generate_series(1, 36) g;
select tests.rows('público', 'no pasa de 40 al día en todo el sitio',
  $q$select public.suggest_change(tests.cafe('uno'), 'other', 'texto ' || g) from generate_series(1, 9) g; select * from tests.suggestions()$q$, 40);
update public.cafe_suggestions set created_at = now() - interval '100 days', reviewed_at = now() - interval '91 days' where status = 'done';
select tests.rows('público', 'al mandar una se borran las revisadas hace más de 90 días', tests.suggest('uno', 'closed', null) || 'select * from tests.suggestions()', 2);

-- Cafeterías sugeridas: igual que las sugerencias -----------------------------------------------------
insert into public.new_cafe_suggestions (name, area, instagram) values ('Café Nube', 'Centro', 'cafe.nube');
select tests.rows(who, 'cafeterías sugeridas que ve', 'select * from public.new_cafe_suggestions', wanted)
from (values ('admin', 1), ('encargado', 0), ('usuario', 0), ('pendiente', 0), ('cliente', 0)) v (who, wanted);
select tests.denied('público', 'no lee las cafeterías sugeridas', 'select * from public.new_cafe_suggestions');
select tests.rows(who, 'cafeterías sugeridas que revisa', $q$update public.new_cafe_suggestions set status = 'done', reviewed_at = now()$q$, wanted)
from (values ('admin', 1), ('encargado', 0), ('usuario', 0), ('cliente', 0)) v (who, wanted);
select tests.denied(who, 'no cambia una cafetería sugerida', $q$update public.new_cafe_suggestions set name = 'xx'$q$)
from unnest(array['admin', 'encargado', 'público']) who;
select tests.denied(who, 'no agrega cafeterías sugeridas directo', $q$insert into public.new_cafe_suggestions (name, area) values ('xx', 'xx')$q$)
from unnest(array['admin', 'usuario', 'cliente', 'público']) who;

create function tests.new_cafes() returns setof public.new_cafe_suggestions language sql stable security definer
as $$ select * from public.new_cafe_suggestions $$;
create function tests.suggest_cafe(p_name text, p_area text, p_instagram text) returns text language sql stable
as $$ select format('select public.suggest_cafe(%L, %L, %L);', p_name, p_area, p_instagram) $$;
select tests.rows(who, 'sugiere una cafetería', tests.suggest_cafe('  Dos   Lunas ', 'Jardín', ' ') || $q$select * from tests.new_cafes() where name = 'Dos Lunas' and instagram is null$q$, 1)
from unnest(array['público', 'cliente', 'usuario', 'encargado']) who;
select tests.rows('público', 'la misma cafetería no se repite, otra zona sí', tests.suggest_cafe('café nube', 'centro', null) || tests.suggest_cafe('Café Nube', 'Jardín', null) || 'select * from tests.new_cafes()', 2);
select tests.denied('público', 'no sugiere una cafetería ' || label, tests.suggest_cafe(name, area, instagram), code)
from (values
  ('con enlace', 'https://x.mx', 'Centro', null, 'P0001'), ('sin nombre', ' ', 'Centro', null, '23514'), ('sin zona', 'Luna', '', null, '23514'),
  ('con nombre nulo', null, 'Centro', null, '23502'), ('con Instagram inválido', 'Luna', 'Centro', 'a/b', '23514'), ('muy larga', repeat('x', 81), 'Centro', null, '23514')
) v (label, name, area, instagram, code);
select tests.rows('público', 'no pasa de 20 cafeterías al día',
  $q$select public.suggest_cafe('Café ' || g, 'Centro', null) from generate_series(1, 25) g; select * from tests.new_cafes()$q$, 20);
insert into public.new_cafe_suggestions (name, area, created_at) select 'Vieja ' || g, 'Centro', now() - interval '3 days' from generate_series(1, 38) g;
select tests.rows('público', 'no pasa de 40 cafeterías sin revisar',
  $q$select public.suggest_cafe('Café ' || g, 'Centro', null) from generate_series(1, 5) g; select * from tests.new_cafes()$q$, 40);
update public.new_cafe_suggestions set status = 'done', reviewed_at = now() - interval '91 days' where name like 'Vieja%';
select tests.rows('público', 'al sugerir otra se borran las revisadas hace más de 90 días', tests.suggest_cafe('Luna', 'Centro', null) || 'select * from tests.new_cafes()', 2);

-- Al bajar de nivel se pierde lo que ese nivel incluía.
update public.cafe_plans set plan_key = 'basico';
select tests.rows('ayudante', 'sin equipo en el nivel ya no edita', $q$update public.cafes set description = 'x' where id = tests.cafe('uno')$q$, 0);
select tests.rows('encargado', 'sin estadísticas en el nivel no las ve', 'select * from public.cafe_stats', 0);
update public.cafe_plans set plan_key = 'pro';

-- Cliente frecuente: las tablas están cerradas y solo el mostrador pone sellos ------------------------
select tests.denied(who, 'no lee ' || t, format('select * from public.%I', t))
from unnest(array['cliente', 'encargado', 'admin', 'público']) who,
  unnest(array['loyalty_programs', 'loyalty_customers', 'loyalty_cards', 'loyalty_stamps', 'loyalty_rewards', 'loyalty_codes', 'loyalty_transfers']) t;

insert into public.loyalty_programs (cafe_id, goal, reward) values (tests.cafe('uno'), 5, 'Café gratis');
insert into public.loyalty_customers (user_id, name) select tests.id(p), p from unnest(array['cliente', 'encargado']) p;
insert into public.loyalty_codes (code, user_id, expires_at) values
  ('AAAAAA', tests.id('cliente'), now() + interval '5 minutes'),
  ('BBBBBB', tests.id('encargado'), now() + interval '5 minutes'),
  ('CCCCCC', tests.id('cliente'), now() - interval '1 hour');

select tests.rows(who, 'pone un sello', $q$select public.give_loyalty_stamp(tests.cafe('uno'), 'AAAAAA')$q$, 1)
from unnest(array['encargado', 'ayudante', 'admin']) who;
select tests.denied(who, 'no pone sellos en Uno', $q$select public.give_loyalty_stamp(tests.cafe('uno'), 'AAAAAA')$q$)
from unnest(array['cliente', 'encargado de Dos', 'usuario', 'público']) who;
select tests.denied('encargado', 'no se pone sellos a sí mismo', $q$select public.give_loyalty_stamp(tests.cafe('uno'), 'BBBBBB')$q$, 'P0001');
select tests.denied('encargado', 'no usa un código vencido', $q$select public.give_loyalty_stamp(tests.cafe('uno'), 'CCCCCC')$q$, 'P0001');
select tests.denied(who, 'no cambia la tarjeta de Uno', $q$select public.save_loyalty_program(tests.cafe('uno'), '{"goal":4,"reward":"x"}')$q$)
from unnest(array['cliente', 'encargado de Dos', 'usuario']) who;
select tests.rows('cliente', 'saca su tarjeta', $q$select public.join_loyalty(tests.cafe('uno'), 'Ana')$q$, 1);
\o
