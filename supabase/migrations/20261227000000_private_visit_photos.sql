-- Las fotos de las visitas pasan a un almacén privado: solo abren con sesión y permiso.
-- Al publicar una en la ficha se hace una copia en cafe-photos/shared/, que se borra al dejar de compartirla.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('visit-photos', 'visit-photos', false, 1048576, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

alter table public.photos
  -- Copia pública de la foto de una visita, si se publicó.
  add column public_path text unique check (public_path like 'shared/%');

create or replace function public.guard_shared_photo()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.owner_type <> 'visit' then
    new.share_status := 'private';
    new.cafe_id := null;
    new.public_path := null;
    return new;
  end if;
  if tg_op = 'UPDATE' and (new.storage_path, new.owner_type, new.owner_id) is distinct from (old.storage_path, old.owner_type, old.owner_id) then
    raise exception 'una foto no puede cambiar de archivo ni de visita';
  end if;
  if new.share_status in ('published', 'declined')
    and (tg_op = 'INSERT' or new.share_status is distinct from old.share_status)
    and not public.is_admin() then
    raise exception 'solo un administrador puede publicar fotos' using errcode = '42501';
  end if;
  if new.share_status in ('private', 'declined') then
    new.public_path := null;
  end if;
  -- Quien pone la ruta puede después borrar ese archivo: por eso solo el administrador.
  if new.public_path is not null
    and (tg_op = 'INSERT' or new.public_path is distinct from old.public_path)
    and not public.is_admin() then
    raise exception 'solo un administrador puede publicar fotos' using errcode = '42501';
  end if;
  new.cafe_id := case when new.share_status = 'private' then null
    else (select v.cafe_id from public.visits v where v.id = new.owner_id) end;
  return new;
end;
$$;

-- Almacén privado: cada quien lo de sus visitas; el administrador solo lee lo que se compartió.
create function public.is_shared_visit_file(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin() and exists (
    select 1 from public.photos p
    where p.owner_type = 'visit' and p.storage_path = p_name and p.share_status in ('proposed', 'published')
  );
$$;

create policy "Cada quien guarda las fotos privadas de sus visitas" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'visit-photos' and public.owns_visit_file(name));
create policy "Cada quien borra las fotos privadas de sus visitas" on storage.objects
  for delete to authenticated
  using (bucket_id = 'visit-photos' and public.owns_visit_file(name));
create policy "Leer fotos de visitas propias o compartidas" on storage.objects
  for select to authenticated
  using (bucket_id = 'visit-photos' and (public.owns_visit_file(name) or public.is_shared_visit_file(name)));

-- Copia pública: la hace el administrador; el dueño de la foto también puede borrarla.
create function public.owns_public_copy(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_access() and exists (
    select 1 from public.photos p
    join public.visits v on v.id = p.owner_id
    where p.owner_type = 'visit' and p.public_path = p_name and v.user_id = (select auth.uid())
  );
$$;

create policy "Cada quien borra la copia pública de sus fotos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'cafe-photos' and public.owns_public_copy(name));
-- Storage necesita poder leer el archivo para borrarlo.
create policy "Cada quien lee la copia pública de sus fotos" on storage.objects
  for select to authenticated
  using (bucket_id = 'cafe-photos' and public.owns_public_copy(name));

-- Revisar una foto: ahora también da su archivo público y recibe la copia recién hecha.
drop function public.list_shared_photos();
create function public.list_shared_photos()
returns table (
  id uuid,
  storage_path text,
  public_path text,
  share_status public.photo_share,
  cafe_id uuid,
  cafe_name text,
  author_name text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede revisar fotos' using errcode = '42501';
  end if;
  return query
    select p.id, p.storage_path, p.public_path, p.share_status, c.id, c.name, a.display_name, p.created_at
    from public.photos p
    join public.cafes c on c.id = p.cafe_id
    join public.visits v on v.id = p.owner_id
    left join public.profiles a on a.id = v.user_id
    where p.owner_type = 'visit' and p.share_status in ('proposed', 'published')
    order by p.share_status, p.created_at desc
    limit 300;
end;
$$;

drop function public.review_photo(uuid, boolean);
create function public.review_photo(p_photo_id uuid, p_publish boolean, p_public_path text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede publicar fotos' using errcode = '42501';
  end if;
  update public.photos p
  set share_status = case when p_publish then 'published' else 'declined' end::public.photo_share,
    public_path = coalesce(p_public_path, p.public_path)
  where p.id = p_photo_id and p.owner_type = 'visit' and p.share_status in ('proposed', 'published');
  if not found then
    raise exception 'esa foto ya no está compartida';
  end if;
end;
$$;

-- Temporal: mover las fotos anteriores desde el panel. Otra migración quita esta parte al terminar.
create function public.list_visit_files_to_move()
returns table (storage_path text, photo_id uuid, needs_public_copy boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede mover fotos' using errcode = '42501';
  end if;
  return query
    select o.name, p.id, coalesce(p.share_status = 'published' and p.public_path is null, false)
    from storage.objects o
    left join public.photos p on p.storage_path = o.name and p.owner_type = 'visit'
    where o.bucket_id = 'cafe-photos' and o.name like 'visit/%'
    order by o.name;
end;
$$;

create policy "Temporal: admin lee las fotos por mover" on storage.objects
  for select to authenticated
  using (bucket_id = 'cafe-photos' and name like 'visit/%' and (select public.is_admin()));
create policy "Temporal: admin guarda las fotos movidas" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'visit-photos' and name like 'visit/%' and (select public.is_admin()));

revoke execute on function public.is_shared_visit_file(text), public.owns_public_copy(text), public.list_shared_photos(),
  public.review_photo(uuid, boolean, text), public.list_visit_files_to_move()
  from public, anon;
grant execute on function public.is_shared_visit_file(text), public.owns_public_copy(text), public.list_shared_photos(),
  public.review_photo(uuid, boolean, text), public.list_visit_files_to_move()
  to authenticated;
