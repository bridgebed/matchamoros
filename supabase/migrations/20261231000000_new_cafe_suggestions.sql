-- Cafeterías que faltan en el directorio y que cualquiera puede sugerir, sin cuenta.
-- Va después de 20261230000000_cafe_suggestions.sql.
-- La app sigue funcionando sin esta migración: solo no se reciben cafeterías nuevas.

-- En su propia tabla: todavía no hay una cafetería a la que ligarlas. No se guarda quién la mandó ni desde dónde.
create table public.new_cafe_suggestions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  -- Colonia o referencia, como la escriba la gente.
  area text not null check (char_length(area) between 2 and 80),
  instagram text check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  status text not null default 'pending' check (status in ('pending', 'done', 'dismissed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index new_cafe_suggestions_created_idx on public.new_cafe_suggestions (created_at);

alter table public.new_cafe_suggestions enable row level security;

create policy "Admin lee las cafeterías sugeridas" on public.new_cafe_suggestions
  for select to authenticated using ((select public.is_admin()));
create policy "Admin revisa las cafeterías sugeridas" on public.new_cafe_suggestions
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Recibe una cafetería. Devuelve 'received', o 'full' si ya no caben más por ahora.
-- Cualquiera puede llamarla, así que aquí se vuelve a revisar todo lo que ya cuida la app.
create function public.suggest_cafe(p_name text, p_area text, p_instagram text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := trim(regexp_replace(p_name, '\s+', ' ', 'g'));
  v_area text := trim(regexp_replace(p_area, '\s+', ' ', 'g'));
  v_today timestamptz := date_trunc('day', now(), 'America/Matamoros');
begin
  if concat(v_name, ' ', v_area) ~* '://|www\.' then
    raise exception 'la sugerencia no puede llevar enlaces';
  end if;

  -- Una a la vez, para que varias simultáneas no se salten los topes.
  perform pg_advisory_xact_lock(hashtext('matchamoros:cafeterias-sugeridas'));
  delete from public.new_cafe_suggestions s where s.reviewed_at < now() - interval '90 days';

  -- La misma dos veces cuenta como una. Con otra zona puede ser otra sucursal.
  if exists (
    select 1 from public.new_cafe_suggestions s
    where s.status = 'pending' and lower(s.name) = lower(v_name) and lower(s.area) = lower(v_area)
  ) then
    return 'received';
  end if;

  -- Hasta 40 sin revisar y 20 al día.
  if (select count(*) from public.new_cafe_suggestions s where s.status = 'pending') >= 40
    or (select count(*) from public.new_cafe_suggestions s where s.created_at >= v_today) >= 20 then
    return 'full';
  end if;

  insert into public.new_cafe_suggestions (name, area, instagram) values (v_name, v_area, nullif(trim(p_instagram), ''));
  return 'received';
end;
$$;

-- Permisos de la API (el proyecto no los da solos; ver 20261216120000).
-- Solo se agregan con la función de arriba, y al revisarlas nada más cambia su estado.
revoke all on public.new_cafe_suggestions from anon, authenticated;
grant select, update (status, reviewed_at) on public.new_cafe_suggestions to authenticated;
grant all on public.new_cafe_suggestions to service_role;
grant execute on function public.suggest_cafe(text, text, text) to anon, authenticated, service_role;

-- Para que la API vea lo nuevo de inmediato.
notify pgrst, 'reload schema';
