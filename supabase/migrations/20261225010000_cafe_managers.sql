-- Encargados: una cuenta aprobada puede editar la ficha de la cafetería que un administrador le asigne.
-- Edita datos, horarios, atributos, menú, promos y fotos. No puede publicarla ni ocultarla,
-- cambiar su dirección en el directorio, ni tocar otras cafeterías.
-- La app sigue funcionando sin esta migración: solo no se pueden asignar encargados.

create table public.cafe_managers (
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (cafe_id, user_id)
);

create index cafe_managers_user_idx on public.cafe_managers (user_id);

alter table public.cafe_managers enable row level security;

create policy "Cada quien ve qué cafeterías administra" on public.cafe_managers
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- ¿La cafetería está a cargo de esta cuenta? Al quitarle el acceso a la cuenta deja de estarlo.
create function public.manages_cafe(p_cafe_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_access() and exists (
    select 1 from public.cafe_managers m
    where m.cafe_id = p_cafe_id and m.user_id = (select auth.uid())
  );
$$;

-- Ficha ----------------------------------------------------------------------------
create policy "Encargados leen su cafetería" on public.cafes
  for select to authenticated using (public.manages_cafe(id));
create policy "Encargados editan su cafetería" on public.cafes
  for update to authenticated
  using (public.manages_cafe(id)) with check (public.manages_cafe(id));

create function public.guard_managed_cafe()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_admin() or not public.manages_cafe(old.id) then
    return new;
  end if;
  if new.is_published is distinct from old.is_published then
    raise exception 'solo un administrador puede publicar u ocultar la cafetería' using errcode = '42501';
  end if;
  -- El enlace público no cambia aunque la cafetería corrija su nombre.
  new.slug := old.slug;
  return new;
end;
$$;

create trigger cafes_guard_managed
  before update on public.cafes
  for each row execute function public.guard_managed_cafe();

create policy "Encargados administran sus horarios" on public.cafe_hours
  for all to authenticated
  using (public.manages_cafe(cafe_id)) with check (public.manages_cafe(cafe_id));
create policy "Encargados administran sus días especiales" on public.cafe_special_days
  for all to authenticated
  using (public.manages_cafe(cafe_id)) with check (public.manages_cafe(cafe_id));
create policy "Encargados administran sus atributos" on public.cafe_attributes
  for all to authenticated
  using (public.manages_cafe(cafe_id)) with check (public.manages_cafe(cafe_id));
create policy "Encargados administran su menú" on public.menu_items
  for all to authenticated
  using (public.manages_cafe(cafe_id)) with check (public.manages_cafe(cafe_id));
create policy "Encargados administran sus precios" on public.menu_item_prices
  for all to authenticated
  using (exists (select 1 from public.menu_items i where i.id = menu_item_id and public.manages_cafe(i.cafe_id)))
  with check (exists (select 1 from public.menu_items i where i.id = menu_item_id and public.manages_cafe(i.cafe_id)));
create policy "Encargados administran sus eventos" on public.happenings
  for all to authenticated
  using (public.manages_cafe(cafe_id)) with check (public.manages_cafe(cafe_id));

-- Fotos: solo las de la ficha; las que comparten los usuarios las revisa el administrador.
create policy "Encargados administran las fotos de su cafetería" on public.photos
  for all to authenticated
  using (owner_type = 'cafe' and public.manages_cafe(owner_id))
  with check (owner_type = 'cafe' and public.manages_cafe(owner_id));

-- Tope para no llenar el plan gratuito; el administrador no tiene tope.
-- El mismo número está en src/modules/photos/domain/photo.ts (MAX_CAFE_PHOTOS).
create function public.limit_cafe_photos()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.owner_type = 'cafe' and not public.is_admin() and public.manages_cafe(new.owner_id) and (
    select count(*) from public.photos where owner_type = 'cafe' and owner_id = new.owner_id
  ) >= 20 then
    raise exception 'la ficha ya tiene 20 fotos, el máximo';
  end if;
  return new;
end;
$$;

create trigger photos_limit_per_cafe
  before insert on public.photos
  for each row execute function public.limit_cafe_photos();

-- Storage: las rutas son cafe/<id de la cafetería>/<archivo>.
create function public.manages_cafe_file(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select split_part(p_name, '/', 1) = 'cafe' and public.has_access() and exists (
    select 1 from public.cafe_managers m
    where m.user_id = (select auth.uid()) and m.cafe_id::text = split_part(p_name, '/', 2)
  );
$$;

create policy "Encargados suben fotos de su cafetería" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'cafe-photos' and public.manages_cafe_file(name));
create policy "Encargados borran fotos de su cafetería" on storage.objects
  for delete to authenticated
  using (bucket_id = 'cafe-photos' and public.manages_cafe_file(name));
-- Storage necesita poder leer el archivo para borrarlo.
create policy "Encargados leen los archivos de su cafetería" on storage.objects
  for select to authenticated
  using (bucket_id = 'cafe-photos' and public.manages_cafe_file(name));

-- Estilo de la ficha: si su migración se aplica después de esta, ella crea la misma política.
do $$
begin
  if to_regclass('public.cafe_styles') is not null then
    create policy "Encargados administran el estilo de su cafetería" on public.cafe_styles
      for all to authenticated
      using (public.manages_cafe(cafe_id)) with check (public.manages_cafe(cafe_id));
  end if;
end;
$$;

-- Asignar --------------------------------------------------------------------------
create function public.set_cafe_manager(p_cafe_id uuid, p_user_id uuid, p_manages boolean)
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
    delete from public.cafe_managers where cafe_id = p_cafe_id and user_id = p_user_id;
    return;
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id and status = 'approved' and not is_admin) then
    raise exception 'esa cuenta no tiene acceso o es de un administrador';
  end if;
  insert into public.cafe_managers (cafe_id, user_id) values (p_cafe_id, p_user_id) on conflict do nothing;
end;
$$;

-- Permisos de la API (el proyecto no los da solos; ver 20261216120000).
-- Solo se asigna con set_cafe_manager(): nadie escribe directo en la tabla.
revoke all on public.cafe_managers from anon, authenticated;
grant select on public.cafe_managers to authenticated;
grant all on public.cafe_managers to service_role;
grant execute on function public.manages_cafe(uuid), public.manages_cafe_file(text) to authenticated, service_role;
revoke execute on function public.set_cafe_manager(uuid, uuid, boolean) from public, anon;
grant execute on function public.set_cafe_manager(uuid, uuid, boolean) to authenticated, service_role;

-- Para que la API vea la tabla nueva de inmediato.
notify pgrst, 'reload schema';
