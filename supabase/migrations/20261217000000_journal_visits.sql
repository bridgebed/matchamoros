-- Fase 2: diario de visitas, calificaciones y catas.
-- Todo es privado: cada quien ve y escribe solo sus visitas (RLS por user_id).

-- Dimensiones de calificación como datos (agregar una no requiere migrar código).
create table public.rating_dimensions (
  key text primary key check (key ~ '^[a-z][a-z0-9_]*$'),
  label text not null,
  sort_order smallint not null default 0
);

-- Visita: la entrada del diario.
create table public.visits (
  -- El id lo puede generar el celular: así guardar dos veces la misma visita
  -- (por ejemplo, al sincronizar sin señal) no la duplica.
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  visited_at timestamptz not null default now(),
  companions text check (char_length(companions) <= 200),
  mood text check (char_length(mood) <= 40),
  weather text check (char_length(weather) <= 40),
  spent_mxn numeric(8, 2) check (spent_mxn >= 0),
  notes text check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index visits_user_date_idx on public.visits (user_id, visited_at desc);
create index visits_cafe_idx on public.visits (cafe_id, visited_at desc);

create trigger visits_set_updated_at
  before update on public.visits
  for each row execute function public.set_updated_at();

create table public.visit_ratings (
  visit_id uuid not null references public.visits (id) on delete cascade,
  dimension_key text not null references public.rating_dimensions (key) on update cascade,
  score smallint not null check (score between 1 and 5),
  primary key (visit_id, dimension_key)
);

-- Cata: lo que probaste. Si el producto no está en el menú se usa free_name.
create table public.tastings (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.visits (id) on delete cascade,
  menu_item_id uuid references public.menu_items (id) on delete set null,
  free_name text check (char_length(free_name) <= 120),
  score smallint not null check (score between 1 and 5),
  acidity smallint check (acidity between 1 and 5),
  body smallint check (body between 1 and 5),
  sweetness smallint check (sweetness between 1 and 5),
  flavor_notes text[] not null default '{}',
  would_order_again boolean,
  notes text check (char_length(notes) <= 2000),
  sort_order smallint not null default 0,
  check (menu_item_id is not null or free_name is not null)
);

create index tastings_visit_idx on public.tastings (visit_id, sort_order);
create index tastings_menu_item_idx on public.tastings (menu_item_id);

-- RLS ----------------------------------------------------------------------------
alter table public.rating_dimensions enable row level security;
alter table public.visits enable row level security;
alter table public.visit_ratings enable row level security;
alter table public.tastings enable row level security;

create policy "Usuarios leen dimensiones" on public.rating_dimensions
  for select to authenticated using (true);
create policy "Admin administra dimensiones" on public.rating_dimensions
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Cada quien administra sus visitas" on public.visits
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create function public.owns_visit(p_visit_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.visits v
    where v.id = p_visit_id and v.user_id = (select auth.uid())
  );
$$;

create policy "Cada quien administra las calificaciones de sus visitas" on public.visit_ratings
  for all to authenticated
  using (public.owns_visit(visit_id)) with check (public.owns_visit(visit_id));

create policy "Cada quien administra las catas de sus visitas" on public.tastings
  for all to authenticated
  using (public.owns_visit(visit_id)) with check (public.owns_visit(visit_id));

-- Guardado atómico de una visita con sus calificaciones y catas ----------------
-- Upsert por id: repetir la misma llamada deja el mismo resultado (idempotente).
-- p_visit:    {"id","cafe_id","visited_at","companions","mood","weather","spent_mxn","notes"}
-- p_ratings:  [{"dimension_key":"ambiente","score":4}, ...]
-- p_tastings: [{"menu_item_id":null,"free_name":"Latte","score":5,"acidity":2,...}, ...]
create function public.save_visit(p_visit jsonb, p_ratings jsonb, p_tastings jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid := coalesce((p_visit ->> 'id')::uuid, gen_random_uuid());
begin
  insert into public.visits as v (id, cafe_id, visited_at, companions, mood, weather, spent_mxn, notes)
  values (
    v_id,
    (p_visit ->> 'cafe_id')::uuid,
    coalesce((p_visit ->> 'visited_at')::timestamptz, now()),
    p_visit ->> 'companions',
    p_visit ->> 'mood',
    p_visit ->> 'weather',
    (p_visit ->> 'spent_mxn')::numeric,
    p_visit ->> 'notes'
  )
  on conflict (id) do update set
    cafe_id = excluded.cafe_id,
    visited_at = excluded.visited_at,
    companions = excluded.companions,
    mood = excluded.mood,
    weather = excluded.weather,
    spent_mxn = excluded.spent_mxn,
    notes = excluded.notes
  where v.user_id = (select auth.uid());

  if not found then
    raise exception 'No puedes editar esta visita' using errcode = '42501';
  end if;

  delete from public.visit_ratings where visit_id = v_id;
  insert into public.visit_ratings (visit_id, dimension_key, score)
  select v_id, r ->> 'dimension_key', (r ->> 'score')::smallint
  from jsonb_array_elements(coalesce(p_ratings, '[]'::jsonb)) as r;

  delete from public.tastings where visit_id = v_id;
  insert into public.tastings (
    visit_id, menu_item_id, free_name, score, acidity, body, sweetness,
    flavor_notes, would_order_again, notes, sort_order
  )
  select
    v_id,
    (t ->> 'menu_item_id')::uuid,
    t ->> 'free_name',
    (t ->> 'score')::smallint,
    (t ->> 'acidity')::smallint,
    (t ->> 'body')::smallint,
    (t ->> 'sweetness')::smallint,
    coalesce(array(select jsonb_array_elements_text(t -> 'flavor_notes')), '{}'),
    (t ->> 'would_order_again')::boolean,
    t ->> 'notes',
    (ord - 1)::smallint
  from jsonb_array_elements(coalesce(p_tastings, '[]'::jsonb)) with ordinality as x (t, ord);

  return v_id;
end;
$$;

-- Permisos de la API (el proyecto no los da solos; ver 20261216120000).
grant select on public.rating_dimensions to authenticated;
grant select, insert, update, delete on public.visits, public.visit_ratings, public.tastings to authenticated;
grant all on public.rating_dimensions, public.visits, public.visit_ratings, public.tastings to service_role;
grant execute on function public.owns_visit(uuid) to authenticated, service_role;
grant execute on function public.save_visit(jsonb, jsonb, jsonb) to authenticated, service_role;

-- Datos de referencia (idempotente) ------------------------------------------
insert into public.rating_dimensions (key, label, sort_order) values
  ('ambiente', 'Ambiente', 1),
  ('servicio', 'Servicio', 2),
  ('valor', 'Precio / valor', 3),
  ('limpieza', 'Limpieza', 4),
  ('trabajo_remoto', 'Para trabajar', 5)
on conflict (key) do update set label = excluded.label, sort_order = excluded.sort_order;
