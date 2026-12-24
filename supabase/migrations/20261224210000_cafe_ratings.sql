-- Calificación promedio de cada cafetería, pública.
-- Va después de 20261224180000_user_access.sql.
--
-- Las visitas siguen siendo privadas: esta función solo entrega el promedio y
-- cuántas personas calificaron, nunca quién ni cuándo. Cada persona cuenta una vez
-- (el promedio de sus visitas), así que ir muchas veces no pesa más.
create function public.cafe_ratings()
returns table (cafe_id uuid, average numeric, people integer)
language sql
stable
security definer
set search_path = ''
as $$
  with visit_scores as (
    select v.cafe_id, v.user_id, avg(r.score) as score
    from public.visits v
    join public.visit_ratings r on r.visit_id = v.id
    join public.profiles p on p.id = v.user_id and (p.is_admin or p.status = 'approved')
    where public.cafe_is_visible(v.cafe_id)
    group by v.id
  ),
  person_scores as (
    select s.cafe_id, s.user_id, avg(s.score) as score
    from visit_scores s
    group by s.cafe_id, s.user_id
  )
  select s.cafe_id, round(avg(s.score), 1), count(*)::integer
  from person_scores s
  group by s.cafe_id
  -- Mínimo de personas para publicar: con una o dos se podría deducir qué puso cada quien.
  having count(*) >= 3;
$$;

-- Permisos de la API (el proyecto no los da solos; ver 20261216120000).
revoke execute on function public.cafe_ratings() from public;
grant execute on function public.cafe_ratings() to anon, authenticated, service_role;

-- Que la API vea la función nueva sin esperar.
notify pgrst, 'reload schema';
