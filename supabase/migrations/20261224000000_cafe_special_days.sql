-- Horarios especiales por fecha: ese día cuenta esto en lugar del horario semanal.
-- Sirve para "24 dic: cierra 3 p.m." o "25 dic: cerrado".

create table public.cafe_special_days (
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  -- Fecha local de la cafetería.
  on_date date not null,
  -- Turnos de ese día: [{"opens_at":"08:00","closes_at":"15:00"}]. Lista vacía = cerrado.
  -- Igual que en cafe_hours, closes_at <= opens_at significa que cierra al día siguiente.
  shifts jsonb not null default '[]'::jsonb check (jsonb_typeof(shifts) = 'array'),
  -- Motivo opcional, por ejemplo "Nochebuena".
  note text check (char_length(note) between 1 and 60),
  primary key (cafe_id, on_date)
);

create index cafe_special_days_date_idx on public.cafe_special_days (on_date);

alter table public.cafe_special_days enable row level security;

create policy "Público lee días especiales de cafeterías visibles" on public.cafe_special_days
  for select to anon, authenticated using (public.cafe_is_visible(cafe_id));
create policy "Admin administra días especiales" on public.cafe_special_days
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Guardado atómico: reemplaza los días desde p_from y deja intactos los que ya pasaron.
-- p_days: [{"on_date":"2026-12-24","shifts":[{"opens_at":"08:00","closes_at":"15:00"}],"note":"Nochebuena"}]
create function public.replace_cafe_special_days(p_cafe_id uuid, p_from date, p_days jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.cafe_special_days where cafe_id = p_cafe_id and on_date >= p_from;
  insert into public.cafe_special_days (cafe_id, on_date, shifts, note)
  select p_cafe_id, (d ->> 'on_date')::date, coalesce(d -> 'shifts', '[]'::jsonb), nullif(d ->> 'note', '')
  from jsonb_array_elements(coalesce(p_days, '[]'::jsonb)) as d
  where (d ->> 'on_date')::date >= p_from;
end;
$$;

-- Permisos de la API (el proyecto no los da solos; ver 20261216120000).
grant select on public.cafe_special_days to anon;
grant select, insert, update, delete on public.cafe_special_days to authenticated;
grant all on public.cafe_special_days to service_role;
grant execute on function public.replace_cafe_special_days(uuid, date, jsonb) to authenticated, service_role;

-- Para que la API vea la tabla nueva de inmediato.
notify pgrst, 'reload schema';
