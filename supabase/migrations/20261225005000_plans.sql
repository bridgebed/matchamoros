-- Niveles de las cafeterías (Básico, Plus y Pro) y qué incluye cada uno.
-- Los asigna el administrador a mano; todavía no hay cobro.

create table public.plans (
  key text primary key check (key ~ '^[a-z][a-z0-9_]*$'),
  label text not null check (length(label) between 1 and 30),
  -- Claves de PLAN_FEATURES (src/modules/plans/domain/plan.ts). Se prenden y apagan en Administración > Niveles.
  features text[] not null default '{}',
  -- El primero es el de las cafeterías sin nivel asignado.
  sort_order int not null default 0
);

create table public.cafe_plans (
  cafe_id uuid primary key references public.cafes (id) on delete cascade,
  plan_key text not null references public.plans (key),
  updated_at timestamptz not null default now()
);
create index cafe_plans_plan_idx on public.cafe_plans (plan_key);

create trigger cafe_plans_set_updated_at
  before update on public.cafe_plans
  for each row execute function public.set_updated_at();

insert into public.plans (key, label, features, sort_order) values
  ('basico', 'Básico', '{logo}', 10),
  ('plus', 'Plus', '{logo,color,seal,tagline,highlights,loyalty,stats,branded_posts}', 20),
  ('pro', 'Pro', '{logo,color,seal,tagline,highlights,loyalty,stats,branded_posts,promo_priority,custom_page,loyalty_campaigns,team}', 30)
on conflict (key) do nothing;

-- ¿El nivel de esta cafetería incluye esto? Para políticas y funciones de otras tablas.
-- SECURITY DEFINER para que responda igual aunque quien pregunta no pueda ver la cafetería.
create or replace function public.cafe_has_feature(p_cafe_id uuid, p_feature text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p_feature = any (p.features)
       from public.plans p
       left join public.cafe_plans cp on cp.plan_key = p.key and cp.cafe_id = p_cafe_id
      order by (cp.cafe_id is not null) desc, p.sort_order
      limit 1),
    false);
$$;
revoke all on function public.cafe_has_feature(uuid, text) from public;
grant execute on function public.cafe_has_feature(uuid, text) to anon, authenticated, service_role;

-- Seguridad: el nivel solo lo cambia el administrador, nunca la propia cafetería.
alter table public.plans enable row level security;
alter table public.cafe_plans enable row level security;

create policy "Todos leen los niveles" on public.plans
  for select to anon, authenticated using (true);
create policy "Admin administra niveles" on public.plans
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Público lee el nivel de cafeterías visibles" on public.cafe_plans
  for select to anon, authenticated using (public.cafe_is_visible(cafe_id));
create policy "Admin asigna niveles" on public.cafe_plans
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

grant select on public.plans, public.cafe_plans to anon, authenticated;
grant insert, update, delete on public.plans, public.cafe_plans to authenticated;
grant all on public.plans, public.cafe_plans to service_role;

-- Que la API vea las tablas nuevas sin esperar.
notify pgrst, 'reload schema';
