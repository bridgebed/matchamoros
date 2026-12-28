-- Lo que la gente busca en el directorio sin encontrar nada y los filtros que usa.
-- Va después de 20261227010000_drop_photo_move.sql.
-- La app sigue funcionando sin esta migración: solo no se cuentan las búsquedas.

-- Solo totales por día: no se guarda quién buscó, desde dónde ni con qué dispositivo.
create table public.search_stats (
  -- Fecha local de Matamoros.
  on_date date not null,
  -- Los mismos de SEARCH_EVENTS (src/modules/stats/domain/search-stats.ts):
  -- 'empty' es un texto sin resultados y 'filter', el id de un filtro.
  event text not null check (event in ('empty', 'filter')),
  term text not null check (char_length(term) between 3 and 80),
  total integer not null default 1 check (total > 0),
  primary key (on_date, event, term)
);

alter table public.search_stats enable row level security;

create policy "Admin lee las búsquedas" on public.search_stats
  for select to authenticated using ((select public.is_admin()));

-- Cualquiera puede llamarla, así que aquí se vuelve a revisar todo lo que ya cuida la app.
create function public.track_search(p_event text, p_term text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'America/Matamoros')::date;
  v_term text := lower(trim(regexp_replace(p_term, '\s+', ' ', 'g')));
begin
  if v_term is null or p_event is null then
    return;
  end if;
  if p_event = 'empty' then
    -- Nada que parezca correo, enlace o teléfono.
    if char_length(v_term) not between 3 and 40
      or v_term ~ '@|://|www\.'
      or char_length(regexp_replace(v_term, '\D', '', 'g')) > 5 then
      return;
    end if;
  elsif p_event = 'filter' then
    if v_term !~ '^[a-z][a-z0-9_-]{2,79}$' then
      return;
    end if;
  else
    return;
  end if;
  -- Lo que busca el administrador no cuenta.
  if public.is_admin() then
    return;
  end if;

  -- El tope evita que alguien llene un contador a propósito.
  update public.search_stats s set total = least(s.total + 1, 100000)
  where s.on_date = v_today and s.event = p_event and s.term = v_term;
  if found then
    return;
  end if;

  -- Máximo 200 textos distintos por día, para que nadie llene la base con basura.
  -- Una alta a la vez, para que varias simultáneas no se salten el tope.
  perform pg_advisory_xact_lock(hashtext('matchamoros:busquedas'));
  if (select count(*) from public.search_stats s where s.on_date = v_today and s.event = p_event) >= 200 then
    return;
  end if;
  delete from public.search_stats s where s.on_date < v_today - 90;
  insert into public.search_stats as s (on_date, event, term) values (v_today, p_event, v_term)
  on conflict (on_date, event, term) do update set total = least(s.total + 1, 100000);
end;
$$;

-- Permisos de la API (el proyecto no los da solos; ver 20261216120000).
-- La tabla solo se escribe con la función de arriba.
revoke all on public.search_stats from anon, authenticated;
grant select on public.search_stats to authenticated;
grant all on public.search_stats to service_role;
grant execute on function public.track_search(text, text) to anon, authenticated, service_role;

-- Para que la API vea lo nuevo de inmediato.
notify pgrst, 'reload schema';
