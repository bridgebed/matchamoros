-- Solicitudes sin basura y fotos de visitas que se pueden publicar en la ficha.
-- Va después de 20261224180000_user_access.sql.

-- Solicitudes ---------------------------------------------------------------------
-- Con 20 solicitudes sin revisar ya no entran más. Se cuida aquí porque la API de
-- registro es pública: un robot puede llamarla sin pasar por la app.
create function public.requests_open()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) < 20 from public.profiles where status = 'pending' and not is_admin;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Una a la vez: sin esto, varias solicitudes simultáneas se saltarían el tope.
  perform pg_advisory_xact_lock(hashtext('matchamoros:solicitudes'));
  if not public.requests_open() then
    raise exception 'Hay demasiadas solicitudes sin revisar';
  end if;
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

-- Borra solicitudes con su cuenta. Solo toca pendientes: nunca a quien ya tuvo acceso.
create function public.delete_requests(p_user_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer;
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede borrar solicitudes' using errcode = '42501';
  end if;
  delete from auth.users u
  using public.profiles p
  where p.id = u.id and p.id = any (p_user_ids) and p.status = 'pending' and not p.is_admin;
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

-- Fotos compartidas ---------------------------------------------------------------
-- private: solo la ve quien la subió. proposed: la ofreció para la ficha.
-- published: un administrador la publicó. declined: un administrador no la publicó.
create type public.photo_share as enum ('private', 'proposed', 'published', 'declined');

alter table public.photos
  add column share_status public.photo_share not null default 'private',
  -- Cafetería de la visita, solo si la foto se compartió: el público no puede leer visitas.
  add column cafe_id uuid references public.cafes (id) on delete set null;

create index photos_shared_idx on public.photos (cafe_id) where share_status <> 'private';

create function public.guard_shared_photo()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.owner_type <> 'visit' then
    new.share_status := 'private';
    new.cafe_id := null;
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
  new.cafe_id := case when new.share_status = 'private' then null
    else (select v.cafe_id from public.visits v where v.id = new.owner_id) end;
  return new;
end;
$$;

create trigger photos_guard_shared
  before insert or update on public.photos
  for each row execute function public.guard_shared_photo();

-- Si la visita cambia de cafetería, lo publicado vuelve a revisión para la nueva.
create function public.recheck_shared_photos()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.photos
  set share_status = 'proposed'
  where owner_type = 'visit' and owner_id = new.id and share_status in ('proposed', 'published');
  return null;
end;
$$;

create trigger visits_recheck_shared_photos
  after update of cafe_id on public.visits
  for each row when (new.cafe_id is distinct from old.cafe_id)
  execute function public.recheck_shared_photos();

drop policy "Público lee fotos públicas de cafeterías visibles" on public.photos;
create policy "Público lee fotos públicas de cafeterías visibles" on public.photos
  for select to anon, authenticated
  using (
    (is_public and owner_type = 'cafe' and public.cafe_is_visible(owner_id))
    or (owner_type = 'visit' and share_status = 'published' and public.cafe_is_visible(cafe_id))
  );

-- El administrador solo ve las fotos de otros que ya se compartieron, y sin la visita.
create function public.list_shared_photos()
returns table (
  id uuid,
  storage_path text,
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
    select p.id, p.storage_path, p.share_status, c.id, c.name, a.display_name, p.created_at
    from public.photos p
    join public.cafes c on c.id = p.cafe_id
    join public.visits v on v.id = p.owner_id
    left join public.profiles a on a.id = v.user_id
    where p.owner_type = 'visit' and p.share_status in ('proposed', 'published')
    order by p.share_status, p.created_at desc
    limit 300;
end;
$$;

-- Publica o descarta una foto compartida. Una privada no se puede publicar.
create function public.review_photo(p_photo_id uuid, p_publish boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Solo un administrador puede publicar fotos' using errcode = '42501';
  end if;
  update public.photos
  set share_status = case when p_publish then 'published' else 'declined' end::public.photo_share
  where id = p_photo_id and owner_type = 'visit' and share_status in ('proposed', 'published');
  if not found then
    raise exception 'esa foto ya no está compartida';
  end if;
end;
$$;

-- Permisos de la API (el proyecto no los da solos; ver 20261216120000).
grant execute on function public.requests_open() to anon, authenticated, service_role;
revoke execute on function public.delete_requests(uuid[]), public.list_shared_photos(), public.review_photo(uuid, boolean)
  from public, anon;
grant execute on function public.delete_requests(uuid[]), public.list_shared_photos(), public.review_photo(uuid, boolean)
  to authenticated, service_role;
