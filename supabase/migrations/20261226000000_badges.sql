-- Insignias del diario como datos: el administrador las crea, ilustra, programa por fechas
-- o retira en Administración → Insignias. Lo que cada quien ya ganó se guarda para siempre.

create table public.badges (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  -- Cómo se gana, en palabras. Vacío = la app lo escribe a partir de la regla.
  hint text check (char_length(hint) between 1 and 100),
  -- {"count":"visits","goal":3,"hours":{"from":0,"to":9}}. La app valida las opciones:
  -- una forma nueva de contar o de filtrar no necesita migración.
  rule jsonb not null check (jsonb_typeof(rule) = 'object' and pg_column_size(rule) <= 4000),
  -- Emoji, marco, color y cómo se ve antes de ganarla.
  look jsonb not null default '{}'::jsonb check (jsonb_typeof(look) = 'object' and pg_column_size(look) <= 1000),
  -- Ilustración en el bucket badges; sin ella sale el emoji.
  image_path text check (image_path ~ '^[a-zA-Z0-9-]+\.(webp|png)$'),
  -- Temporal: solo cuentan las visitas entre estas fechas de Matamoros. Vacías = siempre.
  starts_on date,
  ends_on date,
  -- Falso = retirada: ya no se gana y solo la ve quien la tiene.
  is_active boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((starts_on is null) = (ends_on is null) and ends_on >= starts_on)
);

create trigger badges_set_updated_at
  before update on public.badges
  for each row execute function public.set_updated_at();

create table public.badge_awards (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Sin cascada: una insignia que alguien ganó se retira, no se borra.
  badge_id uuid not null references public.badges (id),
  -- La visita con la que se completó. Si se borra, la insignia se queda.
  visit_id uuid references public.visits (id) on delete set null,
  earned_on date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

create index badge_awards_badge_idx on public.badge_awards (badge_id);
create index badge_awards_visit_idx on public.badge_awards (visit_id);

alter table public.badges enable row level security;
alter table public.badge_awards enable row level security;

-- Las programadas y las retiradas no se adelantan ni se enseñan a quien no las tiene.
create policy "Usuarios leen insignias vigentes y las suyas" on public.badges
  for select to authenticated
  using (
    (select public.has_access()) and (
      (is_active and (starts_on is null or starts_on <= (now() at time zone 'America/Matamoros')::date))
      or exists (select 1 from public.badge_awards a where a.badge_id = badges.id and a.user_id = (select auth.uid()))
    )
  );
create policy "Admin administra insignias" on public.badges
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Privadas, como las visitas: ni el administrador ve las de otros. Sin permiso de cambiar ni borrar.
create policy "Cada quien lee sus insignias ganadas" on public.badge_awards
  for select to authenticated
  using (user_id = (select auth.uid()) and (select public.has_access()));
create policy "Cada quien guarda sus insignias ganadas" on public.badge_awards
  for insert to authenticated
  with check (
    user_id = (select auth.uid()) and (select public.has_access())
    and (visit_id is null or public.owns_visit(visit_id))
  );

grant select, insert, update, delete on public.badges to authenticated;
grant select, insert on public.badge_awards to authenticated;
grant all on public.badges, public.badge_awards to service_role;

-- Ilustraciones: lectura por URL, escritura solo del administrador.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('badges', 'badges', true, 1048576, array['image/webp', 'image/png'])
on conflict (id) do nothing;

create policy "Admin sube ilustraciones de insignias" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'badges' and (select public.is_admin()));
create policy "Admin borra ilustraciones de insignias" on storage.objects
  for delete to authenticated
  using (bucket_id = 'badges' and (select public.is_admin()));
-- Storage necesita poder leer el archivo para borrarlo.
create policy "Admin lee ilustraciones de insignias" on storage.objects
  for select to authenticated
  using (bucket_id = 'badges' and (select public.is_admin()));

-- Las 10 que ya existían, con las mismas reglas -----------------------------------
insert into public.badges (name, hint, rule, look, sort_order) values
  ('Primer sorbo',    'Registra tu primera visita',     '{"count":"visits","goal":1}',                               '{"emoji":"☕","color":"bosque"}',    10),
  ('Trotacafés',      'Conoce 5 cafeterías',            '{"count":"cafes","goal":5}',                                '{"emoji":"🧭","color":"cielo"}',     20),
  ('De la casa',      'Ve 5 veces a la misma cafetería','{"count":"same_cafe","goal":5}',                            '{"emoji":"🏡","color":"terracota"}', 30),
  ('Buen paladar',    'Prueba 10 cosas distintas',      '{"count":"tastings","goal":10}',                            '{"emoji":"🍰","color":"grano"}',     40),
  ('Con el sol',      '3 visitas antes de las 9 a.m.',  '{"count":"visits","goal":3,"hours":{"from":0,"to":9}}',     '{"emoji":"🌅","color":"mostaza"}',   50),
  ('Café de noche',   '3 visitas después de las 7 p.m.','{"count":"visits","goal":3,"hours":{"from":19,"to":24}}',   '{"emoji":"🌙","color":"noche"}',     60),
  ('En compañía',     '5 visitas con alguien más',      '{"count":"visits","goal":5,"company":true}',                '{"emoji":"🫶","color":"ciruela"}',   70),
  ('De puño y letra', 'Escribe notas en 5 visitas',     '{"count":"visits","goal":5,"notes":true}',                  '{"emoji":"✍️","color":"cielo"}',     80),
  ('Buena racha',     '4 semanas seguidas con café',    '{"count":"weeks","goal":4}',                                '{"emoji":"🔥","color":"terracota"}', 90),
  ('Gran ruta',       'Conoce 20 cafeterías',           '{"count":"cafes","goal":20}',                               '{"emoji":"🗺️","color":"matcha"}',   100);

-- Para que la API vea las tablas nuevas de inmediato.
notify pgrst, 'reload schema';
