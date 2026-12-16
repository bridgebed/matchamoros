-- Fase 1: menú, precios, fotos y funciones para guardar horarios y atributos.

-- Coordenadas legibles para la app (la columna location sigue siendo la fuente).
alter table public.cafes
  add column lat double precision
    generated always as (extensions.st_y(location::extensions.geometry)) stored,
  add column lng double precision
    generated always as (extensions.st_x(location::extensions.geometry)) stored;

-- Categorías del menú (jerarquía como datos) ---------------------------------
create table public.menu_categories (
  key text primary key check (key ~ '^[a-z][a-z0-9_]*$'),
  label text not null,
  parent_key text references public.menu_categories (key) on update cascade,
  sort_order smallint not null default 0
);

-- Productos del menú -----------------------------------------------------------
create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  category_key text not null references public.menu_categories (key) on update cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text,
  tags text[] not null default '{}',
  is_available boolean not null default true,
  -- Vigencia para menús de temporada; vacío = siempre disponible.
  available_from date,
  available_until date,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (available_until is null or available_from is null or available_until >= available_from)
);

create index menu_items_cafe_idx on public.menu_items (cafe_id, category_key);

create trigger menu_items_set_updated_at
  before update on public.menu_items
  for each row execute function public.set_updated_at();

-- Precios con historial: un cambio de precio es una fila nueva.
create table public.menu_item_prices (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items (id) on delete cascade,
  size_label text not null default 'Único' check (char_length(size_label) between 1 and 40),
  price_mxn numeric(8, 2) not null check (price_mxn >= 0),
  valid_from date not null default current_date,
  created_at timestamptz not null default now()
);

create index menu_item_prices_item_idx on public.menu_item_prices (menu_item_id, size_label, valid_from desc);

-- Precio vigente por producto y presentación.
create view public.menu_item_current_prices
with (security_invoker = true) as
select distinct on (menu_item_id, size_label)
  id, menu_item_id, size_label, price_mxn, valid_from
from public.menu_item_prices
order by menu_item_id, size_label, valid_from desc, created_at desc;

-- Fotos: una sola tabla para todo (DRY) ---------------------------------------
create type public.photo_owner as enum ('cafe', 'menu_item', 'visit', 'happening');

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  owner_type public.photo_owner not null,
  owner_id uuid not null,
  storage_path text not null unique,
  caption text,
  is_public boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);

create index photos_owner_idx on public.photos (owner_type, owner_id, sort_order);

-- RLS ----------------------------------------------------------------------------
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.menu_item_prices enable row level security;
alter table public.photos enable row level security;

create function public.cafe_is_visible(p_cafe_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.cafes c
    where c.id = p_cafe_id and (c.is_published or public.is_admin())
  );
$$;

create policy "Público lee categorías" on public.menu_categories
  for select to anon, authenticated using (true);
create policy "Admin administra categorías" on public.menu_categories
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Público lee menú de cafeterías visibles" on public.menu_items
  for select to anon, authenticated using (public.cafe_is_visible(cafe_id));
create policy "Admin administra menú" on public.menu_items
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Público lee precios de cafeterías visibles" on public.menu_item_prices
  for select to anon, authenticated
  using (exists (
    select 1 from public.menu_items m
    where m.id = menu_item_id and public.cafe_is_visible(m.cafe_id)
  ));
create policy "Admin administra precios" on public.menu_item_prices
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Público lee fotos públicas de cafeterías visibles" on public.photos
  for select to anon, authenticated
  using (
    (select public.is_admin())
    or (is_public and owner_type = 'cafe' and public.cafe_is_visible(owner_id))
  );
create policy "Admin administra fotos" on public.photos
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Guardado atómico de horarios y atributos ------------------------------------
-- p_hours: [{"weekday":1,"opens_at":"08:00","closes_at":"14:00"}, ...]
create function public.replace_cafe_hours(p_cafe_id uuid, p_hours jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.cafe_hours where cafe_id = p_cafe_id;
  insert into public.cafe_hours (cafe_id, weekday, opens_at, closes_at)
  select p_cafe_id, (h ->> 'weekday')::smallint, (h ->> 'opens_at')::time, (h ->> 'closes_at')::time
  from jsonb_array_elements(coalesce(p_hours, '[]'::jsonb)) as h;
end;
$$;

-- p_attributes: {"pet_friendly": true, "noise_level": "tranquilo"}; null = quitar.
create function public.replace_cafe_attributes(p_cafe_id uuid, p_attributes jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.cafe_attributes where cafe_id = p_cafe_id;
  insert into public.cafe_attributes (cafe_id, attribute_key, value)
  select p_cafe_id, a.key, a.value
  from jsonb_each(coalesce(p_attributes, '{}'::jsonb)) as a
  where a.value is not null and a.value <> 'null'::jsonb and a.value <> 'false'::jsonb;
end;
$$;

-- Storage: bucket público de fotos de cafeterías (lectura por URL, escritura solo admin).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cafe-photos', 'cafe-photos', true, 1048576, array['image/webp', 'image/jpeg'])
on conflict (id) do nothing;

create policy "Admin sube fotos de cafeterías" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'cafe-photos' and (select public.is_admin()));
create policy "Admin actualiza fotos de cafeterías" on storage.objects
  for update to authenticated
  using (bucket_id = 'cafe-photos' and (select public.is_admin()));
create policy "Admin borra fotos de cafeterías" on storage.objects
  for delete to authenticated
  using (bucket_id = 'cafe-photos' and (select public.is_admin()));

-- Datos de referencia que la app necesita (idempotente) -------------------------
insert into public.menu_categories (key, label, parent_key, sort_order) values
  ('bebidas',        'Bebidas',              null,      10),
  ('espresso',       'Espresso y con leche', 'bebidas', 11),
  ('filtrado',       'Métodos y filtrados',  'bebidas', 12),
  ('frias',          'Bebidas frías',        'bebidas', 13),
  ('te_matcha',      'Té y matcha',          'bebidas', 14),
  ('otras_bebidas',  'Otras bebidas',        'bebidas', 15),
  ('comida',         'Comida',               null,      20),
  ('salado',         'Salado',               'comida',  21),
  ('postres',        'Postres y pan',        'comida',  22)
on conflict (key) do nothing;

-- Por si el seed de la Fase 0 no se corrió en producción.
insert into public.attribute_definitions (key, label, attribute_group, type, options, icon, sort_order) values
  ('pet_friendly',      'Pet friendly',                 'amenidades', 'boolean', null, 'paw',        10),
  ('board_games',       'Juegos de mesa',               'amenidades', 'boolean', null, 'dice',       20),
  ('wifi',              'Wifi',                         'amenidades', 'boolean', null, 'wifi',       30),
  ('power_outlets',     'Enchufes',                     'amenidades', 'boolean', null, 'plug',       40),
  ('terrace',           'Terraza',                      'amenidades', 'boolean', null, 'sun',        50),
  ('parking',           'Estacionamiento',              'amenidades', 'boolean', null, 'car',        60),
  ('wheelchair_access', 'Accesible en silla de ruedas', 'amenidades', 'boolean', null, 'wheelchair', 70),
  ('card_payment',      'Acepta tarjeta',               'pago',       'boolean', null, 'card',       80),
  ('noise_level',       'Nivel de ruido',               'ambiente',   'enum', '["tranquilo","moderado","animado"]', 'volume', 90),
  ('good_for_work',     'Bueno para trabajar',          'ambiente',   'boolean', null, 'laptop',    100)
on conflict (key) do nothing;
