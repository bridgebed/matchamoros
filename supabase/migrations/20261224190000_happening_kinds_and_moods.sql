-- Tipos de evento y estados de ánimo como datos, para editarlos en Administración → Catálogos.
-- La app anterior sigue funcionando con esta migración aplicada: córrela antes de publicar la nueva.

-- Tipos de evento, promo y temporada ---------------------------------------------
create table public.happening_kinds (
  key text primary key check (key ~ '^[a-z][a-z0-9_]*$'),
  label text not null check (char_length(label) between 1 and 60),
  -- Ejemplos que salen al elegir el tipo.
  hint text check (char_length(hint) <= 40),
  icon text,
  color text not null default 'forest' check (color in ('event', 'promo', 'season', 'forest')),
  -- Cómo empieza el "¿Cuándo?" al crear uno: un día, varios días o siempre.
  default_when text not null default 'always' check (default_when in ('day', 'range', 'always')),
  -- Frase grande de sus posts de Instagram.
  hook text not null default '¡Sí hay!' check (char_length(hook) between 1 and 24),
  sort_order smallint not null default 0
);

insert into public.happening_kinds (key, label, hint, icon, color, default_when, hook, sort_order) values
  ('evento',    'Evento',       'Música, catas',       'music', 'event',  'day',    '¡Lánzate!',   10),
  ('promo',     'Promo',        '2x1, descuentos',     'tag',   'promo',  'always', '¡Sí hay!',    20),
  ('temporada', 'De temporada', 'Por tiempo limitado', 'leaf',  'season', 'range',  '¡Ya llegó!', 30);

alter table public.happenings alter column kind type text using kind::text;
alter table public.happenings
  add constraint happenings_kind_fkey foreign key (kind) references public.happening_kinds (key) on update cascade;
drop type public.happening_kind;

create index happenings_kind_idx on public.happenings (kind);

-- Estados de ánimo de las visitas -------------------------------------------------
create table public.moods (
  key text primary key check (key ~ '^[a-z][a-z0-9_]*$'),
  label text not null check (char_length(label) between 1 and 60),
  emoji text not null check (char_length(emoji) between 1 and 16),
  sort_order smallint not null default 0
);

insert into public.moods (key, label, emoji, sort_order) values
  ('feliz',      'Feliz',      '😊', 10),
  ('tranquilo',  'Tranquilo',  '😌', 20),
  ('productivo', 'Productivo', '💻', 30),
  ('social',     'Social',     '🗣️', 40),
  ('inspirado',  'Inspirado',  '✨', 50),
  ('cansado',    'Cansado',    '🥱', 60);

alter table public.visits
  add constraint visits_mood_fkey foreign key (mood) references public.moods (key) on update cascade;

create index visits_mood_idx on public.visits (mood);

-- RLS y permisos -------------------------------------------------------------------
alter table public.happening_kinds enable row level security;
alter table public.moods enable row level security;

create policy "Público lee tipos de evento" on public.happening_kinds
  for select to anon, authenticated using (true);
create policy "Admin administra tipos de evento" on public.happening_kinds
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Usuarios leen estados de ánimo" on public.moods
  for select to authenticated using (true);
create policy "Admin administra estados de ánimo" on public.moods
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

grant select on public.happening_kinds to anon;
grant select, insert, update, delete on public.happening_kinds, public.moods to authenticated;
grant all on public.happening_kinds, public.moods to service_role;

-- Para que la API vea las tablas nuevas de inmediato.
notify pgrst, 'reload schema';
