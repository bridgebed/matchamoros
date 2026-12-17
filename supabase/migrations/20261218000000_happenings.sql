-- Fase 4: eventos, promos y bebidas de temporada de cada cafetería.

create type public.happening_kind as enum ('evento', 'promo', 'temporada');

create table public.happenings (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  kind public.happening_kind not null,
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 1000),
  -- Vigencia en fechas locales de Matamoros. ends_on vacío = sin fecha de fin.
  starts_on date not null,
  ends_on date,
  -- Días de la semana en que aplica (0 = domingo). Vacío = todos los días.
  weekdays smallint[] not null default '{}'
    check (weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  -- Horario opcional (por ejemplo, un evento de 7 a 9 p.m.).
  starts_at time,
  ends_at time,
  price_mxn numeric(10, 2) check (price_mxn >= 0),
  link text check (link ~* '^https?://'),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on is null or ends_on >= starts_on),
  check (ends_at is null or starts_at is not null)
);

create index happenings_cafe_idx on public.happenings (cafe_id, starts_on);
create index happenings_active_idx on public.happenings (ends_on) where is_published;

create trigger happenings_set_updated_at
  before update on public.happenings
  for each row execute function public.set_updated_at();

alter table public.happenings enable row level security;

create policy "Público lee eventos publicados de cafeterías visibles" on public.happenings
  for select using ((is_published and public.cafe_is_visible(cafe_id)) or (select public.is_admin()));
create policy "Admin administra eventos" on public.happenings
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Permisos de la API (el proyecto no los da solos; ver 20261216120000).
grant select on public.happenings to anon;
grant select, insert, update, delete on public.happenings to authenticated;
grant all on public.happenings to service_role;
