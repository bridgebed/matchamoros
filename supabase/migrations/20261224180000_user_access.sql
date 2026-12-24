-- Usuarios del diario: cualquiera puede pedir acceso y un administrador lo aprueba.
-- Una cuenta sin aprobar no puede leer ni guardar nada del diario (RLS).

create type public.access_status as enum ('pending', 'approved', 'blocked');

-- Quienes ya tenían cuenta conservan su acceso; las cuentas nuevas nacen pendientes.
alter table public.profiles
  add column status public.access_status not null default 'approved',
  add column instagram text check (char_length(instagram) <= 60),
  add column request_note text check (char_length(request_note) <= 500);
alter table public.profiles alter column status set default 'pending';

-- El perfil guarda lo que la persona escribió al solicitar acceso.
-- El estado y el permiso de administrador nunca se toman de esos datos.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, instagram, request_note)
  values (
    new.id,
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'display_name'), 80), ''), split_part(new.email, '@', 1)),
    nullif(left(trim(new.raw_user_meta_data ->> 'instagram'), 60), ''),
    nullif(left(trim(new.raw_user_meta_data ->> 'request_note'), 500), '')
  );
  return new;
end;
$$;

-- 'admin' | 'member' | 'pending' | 'blocked'; null sin sesión.
create function public.my_access()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p.is_admin then 'admin'
    when p.status = 'approved' then 'member'
    else p.status::text
  end
  from public.profiles p
  where p.id = (select auth.uid());
$$;

create function public.has_access()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(public.my_access() in ('admin', 'member'), false);
$$;

create policy "Admin lee perfiles" on public.profiles
  for select to authenticated using ((select public.is_admin()));

-- Diario: además de ser tuyo, tu cuenta debe estar aprobada. --------------------
drop policy "Cada quien administra sus visitas" on public.visits;
create policy "Cada quien administra sus visitas" on public.visits
  for all to authenticated
  using (user_id = (select auth.uid()) and (select public.has_access()))
  with check (user_id = (select auth.uid()) and (select public.has_access()));

-- La usan las políticas de calificaciones, catas y fotos.
create or replace function public.owns_visit(p_visit_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_access() and exists (
    select 1 from public.visits v
    where v.id = p_visit_id and v.user_id = (select auth.uid())
  );
$$;

-- Fotos: las de una visita son solo de quien la registró, ni el administrador las ve.
drop policy "Público lee fotos públicas de cafeterías visibles" on public.photos;
drop policy "Admin administra fotos" on public.photos;
create policy "Público lee fotos públicas de cafeterías visibles" on public.photos
  for select to anon, authenticated
  using (is_public and owner_type = 'cafe' and public.cafe_is_visible(owner_id));
create policy "Admin administra fotos del catálogo" on public.photos
  for all to authenticated
  using (owner_type <> 'visit' and (select public.is_admin()))
  with check (owner_type <> 'visit' and (select public.is_admin()));
create policy "Cada quien administra las fotos de sus visitas" on public.photos
  for all to authenticated
  using (owner_type = 'visit' and public.owns_visit(owner_id))
  with check (owner_type = 'visit' and public.owns_visit(owner_id));

-- Tope por visita para no llenar el plan gratuito; el administrador no tiene tope.
-- El mismo número está en src/modules/photos/domain/photo.ts (MAX_VISIT_PHOTOS).
create function public.limit_visit_photos()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.owner_type = 'visit' and not public.is_admin() and (
    select count(*) from public.photos where owner_type = 'visit' and owner_id = new.owner_id
  ) >= 6 then
    raise exception 'esta visita ya tiene 6 fotos, el máximo';
  end if;
  return new;
end;
$$;

create trigger photos_limit_per_visit
  before insert on public.photos
  for each row execute function public.limit_visit_photos();

-- Storage: las rutas son <tipo>/<id del dueño>/<id de la foto>.
create function public.owns_visit_file(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select split_part(p_name, '/', 1) = 'visit' and public.has_access() and exists (
    select 1 from public.visits v
    where v.user_id = (select auth.uid()) and v.id::text = split_part(p_name, '/', 2)
  );
$$;

create policy "Cada quien sube fotos de sus visitas" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'cafe-photos' and public.owns_visit_file(name));
create policy "Cada quien borra fotos de sus visitas" on storage.objects
  for delete to authenticated
  using (bucket_id = 'cafe-photos' and public.owns_visit_file(name));
-- Storage necesita poder leer el archivo para borrarlo.
create policy "Leer los archivos que puedes borrar" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'cafe-photos'
    and (public.owns_visit_file(name) or (name not like 'visit/%' and (select public.is_admin())))
  );

-- Panel de usuarios. El correo vive en auth.users, que la API no expone: por eso
-- son funciones que revisan is_admin(). Del diario ajeno solo se cuenta cuántas visitas hay.
create function public.list_users()
returns table (
  id uuid,
  email text,
  display_name text,
  instagram text,
  request_note text,
  status public.access_status,
  is_admin boolean,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  visit_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede ver a los usuarios' using errcode = '42501';
  end if;
  return query
    select p.id, u.email::text, p.display_name, p.instagram, p.request_note, p.status, p.is_admin,
      p.created_at, u.last_sign_in_at,
      (select count(*) from public.visits v where v.user_id = p.id)
    from public.profiles p
    join auth.users u on u.id = p.id
    order by p.created_at desc;
end;
$$;

create function public.set_user_access(p_user_id uuid, p_status public.access_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede cambiar accesos' using errcode = '42501';
  end if;
  -- A un administrador no se le quita el acceso desde la app.
  update public.profiles set status = p_status where id = p_user_id and not is_admin;
  if not found then
    raise exception 'esa cuenta no existe o es de un administrador';
  end if;
end;
$$;

-- Permisos de la API (el proyecto no los da solos; ver 20261216120000).
grant execute on function public.my_access(), public.has_access(), public.owns_visit_file(text)
  to authenticated, service_role;
revoke execute on function public.list_users(), public.set_user_access(uuid, public.access_status) from public, anon;
grant execute on function public.list_users(), public.set_user_access(uuid, public.access_status)
  to authenticated, service_role;
