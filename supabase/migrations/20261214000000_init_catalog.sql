-- Fase 0: cimientos del catálogo de cafeterías.
-- La seguridad vive aquí (RLS): el público solo lee cafeterías publicadas;
-- solo un perfil con is_admin = true escribe.

create extension if not exists postgis with schema extensions;
create extension if not exists unaccent with schema extensions;

-- Perfiles ------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Cada quien lee su perfil"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(new.email, '@', 1));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select is_admin from public.profiles where id = (select auth.uid())),
    false
  );
$$;

-- updated_at genérico (DRY) --------------------------------------------------
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Cafeterías -----------------------------------------------------------------
create type public.cafe_status as enum ('active', 'temporarily_closed', 'closed');

create table public.cafes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  description text,
  location extensions.geography (point, 4326) not null,
  address text,
  neighborhood text,
  city text not null default 'Matamoros',
  phone text,
  instagram text,
  website text,
  price_level smallint check (price_level between 1 and 4),
  status public.cafe_status not null default 'active',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index cafes_location_idx on public.cafes using gist (location);
create index cafes_published_idx on public.cafes (is_published) where is_published;

create trigger cafes_set_updated_at
  before update on public.cafes
  for each row execute function public.set_updated_at();

-- Horarios: varios turnos por día; closes_at <= opens_at significa que cierra al día siguiente.
create table public.cafe_hours (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  opens_at time not null,
  closes_at time not null
);

create index cafe_hours_cafe_idx on public.cafe_hours (cafe_id, weekday);

-- Atributos como datos: una característica nueva es una fila, no una columna.
create type public.attribute_type as enum ('boolean', 'enum', 'number', 'text');

create table public.attribute_definitions (
  key text primary key check (key ~ '^[a-z][a-z0-9_]*$'),
  label text not null,
  attribute_group text not null,
  type public.attribute_type not null,
  options jsonb,
  icon text,
  is_filterable boolean not null default true,
  sort_order smallint not null default 0
);

create table public.cafe_attributes (
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  attribute_key text not null references public.attribute_definitions (key) on update cascade,
  value jsonb not null,
  primary key (cafe_id, attribute_key)
);

create index cafe_attributes_key_value_idx on public.cafe_attributes (attribute_key, value);

-- RLS del catálogo ------------------------------------------------------------
alter table public.cafes enable row level security;
alter table public.cafe_hours enable row level security;
alter table public.attribute_definitions enable row level security;
alter table public.cafe_attributes enable row level security;

create policy "Público lee cafeterías publicadas"
  on public.cafes for select to anon, authenticated
  using (is_published or (select public.is_admin()));

create policy "Admin administra cafeterías"
  on public.cafes for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Público lee horarios de cafeterías publicadas"
  on public.cafe_hours for select to anon, authenticated
  using (exists (
    select 1 from public.cafes c
    where c.id = cafe_id and (c.is_published or (select public.is_admin()))
  ));

create policy "Admin administra horarios"
  on public.cafe_hours for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Público lee definiciones de atributos"
  on public.attribute_definitions for select to anon, authenticated
  using (true);

create policy "Admin administra definiciones de atributos"
  on public.attribute_definitions for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Público lee atributos de cafeterías publicadas"
  on public.cafe_attributes for select to anon, authenticated
  using (exists (
    select 1 from public.cafes c
    where c.id = cafe_id and (c.is_published or (select public.is_admin()))
  ));

create policy "Admin administra atributos de cafeterías"
  on public.cafe_attributes for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Consulta ligera para el ping diario que evita la pausa del plan Free.
create function public.ping()
returns text
language sql
stable
as $$ select 'pong'::text $$;

grant execute on function public.ping() to anon;
