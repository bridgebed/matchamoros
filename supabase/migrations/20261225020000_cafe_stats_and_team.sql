-- Estadísticas de cada ficha y equipo de la cafetería.
-- Va después de 20261225005000_plans.sql y 20261225010000_cafe_managers.sql.
-- La app sigue funcionando sin esta migración: solo no se cuentan visitas ni se puede formar equipo.

-- Estadísticas ---------------------------------------------------------------------
-- Solo totales por día: no se guarda nada de quien visita la ficha.
create table public.cafe_stats (
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  -- Fecha local de Matamoros.
  on_date date not null,
  -- Los mismos de CAFE_EVENTS (src/modules/stats/domain/stats.ts).
  event text not null check (event in ('view', 'directions', 'contact')),
  total integer not null default 1 check (total > 0),
  primary key (cafe_id, on_date, event)
);

alter table public.cafe_stats enable row level security;

create policy "Admin lee estadísticas" on public.cafe_stats
  for select to authenticated using ((select public.is_admin()));
create policy "Encargados leen sus estadísticas si su nivel las incluye" on public.cafe_stats
  for select to authenticated
  using (public.manages_cafe(cafe_id) and public.cafe_has_feature(cafe_id, 'stats'));

-- Se cuenta para todas, sea cual sea su nivel: así, si una sube a Plus, ya tiene historial.
create function public.track_cafe_event(p_cafe_id uuid, p_event text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_event is null or p_event not in ('view', 'directions', 'contact') then
    return;
  end if;
  -- Lo que hacen el administrador y la propia cafetería no cuenta.
  if public.is_admin() or public.manages_cafe(p_cafe_id) then
    return;
  end if;
  insert into public.cafe_stats as s (cafe_id, on_date, event)
  select c.id, (now() at time zone 'America/Matamoros')::date, p_event
  from public.cafes c
  where c.id = p_cafe_id and c.is_published
  on conflict (cafe_id, on_date, event) do update set total = s.total + 1;
end;
$$;

-- Equipo ---------------------------------------------------------------------------
-- null: lo asignó el administrador. Con valor: lo agregó ese encargado, y solo entra mientras el nivel incluya equipo.
alter table public.cafe_managers
  add column added_by uuid references public.profiles (id) on delete cascade;

create or replace function public.manages_cafe(p_cafe_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_access() and exists (
    select 1 from public.cafe_managers m
    where m.cafe_id = p_cafe_id and m.user_id = (select auth.uid())
      and (m.added_by is null or public.cafe_has_feature(p_cafe_id, 'team'))
  );
$$;

create or replace function public.manages_cafe_file(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.cafe_managers m
    where m.user_id = (select auth.uid())
      and split_part(p_name, '/', 1) = 'cafe' and m.cafe_id::text = split_part(p_name, '/', 2)
      and public.manages_cafe(m.cafe_id)
  );
$$;

drop policy "Cada quien ve qué cafeterías administra" on public.cafe_managers;
create policy "Cada quien ve qué cafeterías administra" on public.cafe_managers
  for select to authenticated
  using ((select public.is_admin()) or (user_id = (select auth.uid()) and public.manages_cafe(cafe_id)));

-- ¿Puede formar el equipo de esta cafetería? Solo quien asignó el administrador, si el nivel lo incluye.
create function public.leads_cafe(p_cafe_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_access() and public.cafe_has_feature(p_cafe_id, 'team') and exists (
    select 1 from public.cafe_managers m
    where m.cafe_id = p_cafe_id and m.user_id = (select auth.uid()) and m.added_by is null
  );
$$;

-- Vacío para quien no puede formar equipo.
create function public.cafe_team(p_cafe_id uuid)
returns table (user_id uuid, display_name text, email text, is_lead boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, p.display_name, u.email::text, m.added_by is null
  from public.cafe_managers m
  join public.profiles p on p.id = m.user_id
  join auth.users u on u.id = m.user_id
  where m.cafe_id = p_cafe_id and public.leads_cafe(p_cafe_id)
  order by (m.added_by is null) desc, m.created_at;
$$;

create function public.add_cafe_member(p_cafe_id uuid, p_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  if not public.leads_cafe(p_cafe_id) then
    raise exception 'No puedes agregar personas a esta cafetería' using errcode = '42501';
  end if;
  select p.id into v_user
  from auth.users u
  join public.profiles p on p.id = u.id
  where lower(u.email) = lower(trim(p_email)) and p.status = 'approved' and not p.is_admin;
  if v_user is null then
    raise exception 'no hay una cuenta aprobada con ese correo';
  end if;
  -- Una a la vez por cafetería, para que dos altas simultáneas no se salten el tope.
  perform pg_advisory_xact_lock(hashtext('matchamoros:equipo:' || p_cafe_id::text));
  if (select count(*) from public.cafe_managers where cafe_id = p_cafe_id) >= 10 then
    raise exception 'el equipo ya tiene 10 personas, el máximo';
  end if;
  insert into public.cafe_managers (cafe_id, user_id, added_by)
  values (p_cafe_id, v_user, (select auth.uid()))
  on conflict do nothing;
end;
$$;

-- A quien asignó el administrador no se le puede quitar desde aquí.
create function public.remove_cafe_member(p_cafe_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.leads_cafe(p_cafe_id) then
    raise exception 'No puedes quitar personas de esta cafetería' using errcode = '42501';
  end if;
  delete from public.cafe_managers
  where cafe_id = p_cafe_id and user_id = p_user_id and added_by is not null;
end;
$$;

-- Igual que antes, y además: asignar a alguien del equipo lo vuelve titular, y quitar a un titular quita a quienes agregó.
create or replace function public.set_cafe_manager(p_cafe_id uuid, p_user_id uuid, p_manages boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede asignar cafeterías' using errcode = '42501';
  end if;
  if not p_manages then
    delete from public.cafe_managers where cafe_id = p_cafe_id and p_user_id in (user_id, added_by);
    return;
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id and status = 'approved' and not is_admin) then
    raise exception 'esa cuenta no tiene acceso o es de un administrador';
  end if;
  insert into public.cafe_managers (cafe_id, user_id) values (p_cafe_id, p_user_id)
  on conflict (cafe_id, user_id) do update set added_by = null;
end;
$$;

-- Permisos de la API (el proyecto no los da solos; ver 20261216120000).
-- Las tablas solo se escriben con las funciones de arriba.
revoke all on public.cafe_stats from anon, authenticated;
grant select on public.cafe_stats to authenticated;
grant all on public.cafe_stats to service_role;
grant execute on function public.track_cafe_event(uuid, text) to anon, authenticated, service_role;
revoke execute on function public.leads_cafe(uuid), public.cafe_team(uuid), public.add_cafe_member(uuid, text), public.remove_cafe_member(uuid, uuid)
  from public, anon;
grant execute on function public.leads_cafe(uuid), public.cafe_team(uuid), public.add_cafe_member(uuid, text), public.remove_cafe_member(uuid, uuid)
  to authenticated, service_role;

-- Para que la API vea lo nuevo de inmediato.
notify pgrst, 'reload schema';
