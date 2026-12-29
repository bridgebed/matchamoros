-- Sugerencias: cualquiera avisa, sin cuenta, que a una ficha le falta algo o algo está mal.
-- Va después de 20261229000000_cafe_brands.sql.
-- La app sigue funcionando sin esta migración: solo no se reciben sugerencias.

-- No se guarda quién la mandó ni desde dónde.
create table public.cafe_suggestions (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  -- Los mismos de SUGGESTION_TOPICS (src/modules/suggestions/domain/suggestion.ts).
  topic text not null check (topic in ('hours', 'menu', 'location', 'contact', 'closed', 'other')),
  -- Solo "ya cerró" se entiende sin texto.
  message text check (char_length(message) between 1 and 300),
  status text not null default 'pending' check (status in ('pending', 'done', 'dismissed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  check (message is not null or topic = 'closed')
);
create index cafe_suggestions_pending_idx on public.cafe_suggestions (cafe_id) where status = 'pending';
create index cafe_suggestions_created_idx on public.cafe_suggestions (created_at);

alter table public.cafe_suggestions enable row level security;

-- Solo el administrador, a propósito: pueden traer quejas sobre la cafetería, así que su encargado no las ve.
create policy "Admin lee las sugerencias" on public.cafe_suggestions
  for select to authenticated using ((select public.is_admin()));
create policy "Admin revisa las sugerencias" on public.cafe_suggestions
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Recibe una sugerencia. Devuelve 'received', o 'full' si ya no caben más por ahora.
-- Cualquiera puede llamarla, así que aquí se vuelve a revisar todo lo que ya cuida la app.
create function public.suggest_change(p_cafe_id uuid, p_topic text, p_message text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_message text := nullif(regexp_replace(p_message, '^\s+|\s+$', '', 'g'), '');
  v_today timestamptz := date_trunc('day', now(), 'America/Matamoros');
begin
  if not coalesce(public.cafe_is_visible(p_cafe_id), false) then
    raise exception 'esa cafetería no está en el directorio';
  end if;
  if v_message ~* '://|www\.' then
    raise exception 'la sugerencia no puede llevar enlaces';
  end if;

  -- Una a la vez, para que varias simultáneas no se salten los topes.
  perform pg_advisory_xact_lock(hashtext('matchamoros:sugerencias'));
  delete from public.cafe_suggestions s where s.reviewed_at < now() - interval '90 days';

  -- La misma dos veces cuenta como una.
  if exists (
    select 1 from public.cafe_suggestions s
    where s.cafe_id = p_cafe_id and s.topic = p_topic and s.status = 'pending'
      and lower(s.message) is not distinct from lower(v_message)
  ) then
    return 'received';
  end if;

  -- Hasta 10 sin revisar por cafetería y 40 al día en todo el sitio.
  if (select count(*) from public.cafe_suggestions s where s.cafe_id = p_cafe_id and s.status = 'pending') >= 10
    or (select count(*) from public.cafe_suggestions s where s.created_at >= v_today) >= 40 then
    return 'full';
  end if;

  insert into public.cafe_suggestions (cafe_id, topic, message) values (p_cafe_id, p_topic, v_message);
  return 'received';
end;
$$;

-- Permisos de la API (el proyecto no los da solos; ver 20261216120000).
-- Solo se agregan con la función de arriba, y al revisarlas nada más cambia su estado.
revoke all on public.cafe_suggestions from anon, authenticated;
grant select, update (status, reviewed_at) on public.cafe_suggestions to authenticated;
grant all on public.cafe_suggestions to service_role;
grant execute on function public.suggest_change(uuid, text, text) to anon, authenticated, service_role;

-- Para que la API vea lo nuevo de inmediato.
notify pgrst, 'reload schema';
