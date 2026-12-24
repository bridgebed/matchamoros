-- Tarjeta de cliente frecuente: cada cafetería define su tarjeta, sus premios y cuántas visitas pide.
-- El cliente muestra un código que cambia y la cafetería pone el sello: nadie se sella a sí mismo.
-- Las tablas no se escriben directo: todo pasa por las funciones de abajo, que revisan permisos.
-- La app sigue funcionando sin esta migración: solo no hay tarjetas.
-- No depende del orden con las migraciones de encargados (manages_cafe) y de niveles (cafe_has_feature).

create table public.loyalty_programs (
  cafe_id uuid primary key references public.cafes (id) on delete cascade,
  is_active boolean not null default true,
  color text not null default 'forest' check (color in ('forest', 'clay', 'sky', 'bean', 'cream')),
  stamp text not null default 'bean' check (stamp in ('bean', 'heart', 'leaf', 'cup')),
  tagline text check (char_length(tagline) <= 60),
  goal smallint not null check (goal between 4 and 12),
  reward text not null check (char_length(reward) between 1 and 60),
  mid_at smallint,
  mid_reward text check (char_length(mid_reward) between 1 and 60),
  min_purchase numeric(8, 2) check (min_purchase > 0),
  daily_max smallint not null default 1 check (daily_max between 1 and 5),
  reward_days smallint check (reward_days between 7 and 365),
  double_weekday smallint check (double_weekday between 0 and 6),
  updated_at timestamptz not null default now(),
  check ((mid_at is null) = (mid_reward is null)),
  check (mid_at is null or mid_at between 1 and goal - 1)
);

create table public.loyalty_customers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now()
);

-- Copia las reglas al empezar: si la cafetería las cambia, las tarjetas empezadas terminan con las anteriores.
create table public.loyalty_cards (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  goal smallint not null,
  reward text not null,
  mid_at smallint,
  mid_reward text,
  reward_days smallint,
  stamps smallint not null default 0,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  check (stamps between 0 and goal)
);
create unique index loyalty_cards_open_idx on public.loyalty_cards (cafe_id, user_id) where completed_at is null;
create index loyalty_cards_user_idx on public.loyalty_cards (user_id);

-- Un renglón por sello. Los que se pusieron juntos (doble sello) comparten `visit_id`.
create table public.loyalty_stamps (
  id bigint generated always as identity primary key,
  visit_id uuid not null,
  card_id uuid not null references public.loyalty_cards (id) on delete cascade,
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  staff_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  undone_at timestamptz
);
create index loyalty_stamps_cafe_idx on public.loyalty_stamps (cafe_id, created_at desc);
create index loyalty_stamps_card_idx on public.loyalty_stamps (card_id);
create index loyalty_stamps_user_idx on public.loyalty_stamps (user_id);

create table public.loyalty_rewards (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.loyalty_cards (id) on delete cascade,
  stamp_id bigint not null references public.loyalty_stamps (id) on delete cascade,
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null,
  earned_at timestamptz not null default now(),
  expires_at timestamptz,
  redeemed_at timestamptz,
  redeemed_by uuid references auth.users (id) on delete set null
);
create index loyalty_rewards_user_idx on public.loyalty_rewards (user_id);
create index loyalty_rewards_cafe_idx on public.loyalty_rewards (cafe_id, redeemed_at desc);

-- Cada persona ve un código a la vez; el anterior queda unos minutos por si ya la estaban atendiendo.
-- Al ponerle un sello se borran todos los suyos.
create table public.loyalty_codes (
  code text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null
);
create index loyalty_codes_user_idx on public.loyalty_codes (user_id);

-- Para no perder las tarjetas al pasar de una sesión sin cuenta a una cuenta.
create table public.loyalty_transfers (
  token_hash text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null
);

-- RLS activo y sin políticas ni permisos: solo entran las funciones.
alter table public.loyalty_programs enable row level security;
alter table public.loyalty_customers enable row level security;
alter table public.loyalty_cards enable row level security;
alter table public.loyalty_stamps enable row level security;
alter table public.loyalty_rewards enable row level security;
alter table public.loyalty_codes enable row level security;
alter table public.loyalty_transfers enable row level security;
revoke all on public.loyalty_programs, public.loyalty_customers, public.loyalty_cards, public.loyalty_stamps,
  public.loyalty_rewards, public.loyalty_codes, public.loyalty_transfers from anon, authenticated;

-- Cuentas de clientes ---------------------------------------------------------------
-- Un cliente entra sin correo (sesión anónima) o con Google: no es una solicitud para el diario,
-- así que no lleva perfil ni cuenta en el tope de 20. Lo demás queda igual que antes.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce((to_jsonb(new) ->> 'is_anonymous')::boolean, false)
    or new.raw_app_meta_data ->> 'provider' = 'google' then
    return new;
  end if;
  -- Una a la vez: sin esto, varias solicitudes simultáneas se saltarían el tope.
  perform pg_advisory_xact_lock(hashtext('matchamoros:solicitudes'));
  if not public.requests_open() then
    raise exception 'Hay demasiadas solicitudes sin revisar';
  end if;
  insert into public.profiles (id, display_name, instagram, request_note)
  values (
    new.id,
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'display_name'), 80), ''), split_part(new.email, '@', 1)),
    nullif(left(trim(new.raw_user_meta_data ->> 'instagram'), 60), ''),
    nullif(left(trim(new.raw_user_meta_data ->> 'request_note'), 500), '')
  );
  return new;
end;
$$;

-- Permisos --------------------------------------------------------------------------
-- ¿Atiende en esta cafetería? El administrador o un encargado.
create function public.loyalty_is_staff(p_cafe_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_manages boolean := false;
begin
  if public.is_admin() then
    return true;
  end if;
  if to_regprocedure('public.manages_cafe(uuid)') is not null then
    execute 'select public.manages_cafe($1)' into v_manages using p_cafe_id;
  end if;
  return coalesce(v_manages, false);
end;
$$;

-- ¿Su nivel lo incluye? 'loyalty' (la tarjeta) o 'loyalty_campaigns' (segundo premio y doble sello).
-- Mientras no exista la base de niveles, no limita nada.
create function public.loyalty_allows(p_cafe_id uuid, p_feature text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_allowed boolean := true;
begin
  if to_regprocedure('public.cafe_has_feature(uuid, text)') is not null then
    execute 'select public.cafe_has_feature($1, $2)' into v_allowed using p_cafe_id, p_feature;
  end if;
  return coalesce(v_allowed, false);
end;
$$;

-- ¿Se puede sacar tarjeta y juntar sellos aquí?
create function public.loyalty_is_open(p_cafe_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.cafe_is_visible(p_cafe_id)
    and exists (select 1 from public.loyalty_programs p where p.cafe_id = p_cafe_id and p.is_active)
    and public.loyalty_allows(p_cafe_id, 'loyalty');
$$;

create function public.assert_loyalty_staff(p_cafe_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.loyalty_is_staff(p_cafe_id) then
    raise exception 'esta cuenta no atiende en la cafetería' using errcode = '42501';
  end if;
end;
$$;

-- Lo que ve el público -----------------------------------------------------------------
create function public.list_loyalty_programs()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'cafeId', c.id, 'slug', c.slug, 'name', c.name, 'color', p.color, 'stamp', p.stamp, 'tagline', p.tagline,
    'goal', p.goal, 'reward', p.reward,
    'midAt', case when f.campaigns then p.mid_at end,
    'midReward', case when f.campaigns then p.mid_reward end,
    'doubleWeekday', case when f.campaigns then p.double_weekday end,
    'minPurchase', p.min_purchase
  ) order by c.name), '[]')
  from public.loyalty_programs p
  join public.cafes c on c.id = p.cafe_id
  cross join lateral (select public.loyalty_allows(p.cafe_id, 'loyalty_campaigns') as campaigns) f
  where public.loyalty_is_open(p.cafe_id);
$$;

-- Lo del cliente -----------------------------------------------------------------------
-- La tarjeta empezada de alguien, o una nueva con las reglas de hoy.
create function public.open_loyalty_card(p_cafe_id uuid, p_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.loyalty_cards (cafe_id, user_id, goal, reward, mid_at, mid_reward, reward_days)
  select p.cafe_id, p_user_id, p.goal, p.reward,
    case when f.campaigns then p.mid_at end, case when f.campaigns then p.mid_reward end, p.reward_days
  from public.loyalty_programs p
  cross join lateral (select public.loyalty_allows(p.cafe_id, 'loyalty_campaigns') as campaigns) f
  where p.cafe_id = p_cafe_id
  on conflict (cafe_id, user_id) where completed_at is null do nothing;
  select id into v_id from public.loyalty_cards
  where cafe_id = p_cafe_id and user_id = p_user_id and completed_at is null;
  return v_id;
end;
$$;

create function public.join_loyalty(p_cafe_id uuid, p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'tu sesión expiró' using errcode = '42501';
  end if;
  if not public.loyalty_is_open(p_cafe_id) then
    raise exception 'esta cafetería no tiene tarjeta por ahora';
  end if;
  insert into public.loyalty_customers (user_id, name) values (v_user, trim(p_name))
  on conflict (user_id) do update set name = excluded.name;
  perform public.open_loyalty_card(p_cafe_id, v_user);
end;
$$;

-- Estado de las tarjetas de una persona; con p_cafe_id, solo la de esa cafetería.
create function public.loyalty_cards_of(p_user_id uuid, p_cafe_id uuid default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'cafeId', c.id, 'slug', c.slug, 'name', c.name, 'color', p.color, 'stamp', p.stamp, 'tagline', p.tagline,
    'isOpen', public.loyalty_is_open(c.id),
    'stamps', coalesce(k.stamps, 0),
    'goal', coalesce(k.goal, p.goal),
    'reward', coalesce(k.reward, p.reward),
    'midAt', case when k.id is not null then k.mid_at when f.campaigns then p.mid_at end,
    'midReward', case when k.id is not null then k.mid_reward when f.campaigns then p.mid_reward end,
    'doubleWeekday', case when f.campaigns then p.double_weekday end,
    'minPurchase', p.min_purchase,
    'lastStampAt', (select max(s.created_at) from public.loyalty_stamps s
      where s.cafe_id = c.id and s.user_id = p_user_id and s.undone_at is null),
    'rewards', coalesce((
      select jsonb_agg(jsonb_build_object('id', r.id, 'label', r.label, 'expiresAt', r.expires_at) order by r.earned_at)
      from public.loyalty_rewards r
      where r.cafe_id = c.id and r.user_id = p_user_id and r.redeemed_at is null
        and (r.expires_at is null or r.expires_at > now())
    ), '[]')
  ) order by c.name), '[]')
  from public.loyalty_programs p
  join public.cafes c on c.id = p.cafe_id
  left join public.loyalty_cards k on k.cafe_id = c.id and k.user_id = p_user_id and k.completed_at is null
  cross join lateral (select public.loyalty_allows(c.id, 'loyalty_campaigns') as campaigns) f
  where case when p_cafe_id is null
    then exists (select 1 from public.loyalty_cards x where x.cafe_id = c.id and x.user_id = p_user_id)
    else c.id = p_cafe_id end;
$$;

create function public.my_loyalty()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'name', (select name from public.loyalty_customers where user_id = (select auth.uid())),
    'cards', public.loyalty_cards_of((select auth.uid()))
  );
$$;

-- Código vigente de quien tiene la sesión; si ya se usó o venció, uno nuevo.
-- `lastActivity` cambia con cada sello o premio: así la pantalla sabe que ya la atendieron.
create function public.my_loyalty_code()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_letters constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; -- sin 0/O ni 1/I/L, que se confunden
  v_code text;
  v_expires timestamptz;
begin
  if not exists (select 1 from public.loyalty_customers where user_id = v_user) then
    raise exception 'todavía no tienes tarjeta';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('loyalty:' || v_user, 0));
  delete from public.loyalty_codes where user_id = v_user and expires_at < now() - interval '5 minutes';
  select code, expires_at into v_code, v_expires from public.loyalty_codes
  where user_id = v_user and expires_at > now() order by expires_at desc limit 1;
  while v_code is null loop
    select string_agg(substr(v_letters, 1 + (get_byte(b, i) % 31), 1), '') into v_code
    from (select decode(replace(gen_random_uuid()::text, '-', ''), 'hex') as b) r, generate_series(0, 5) i;
    v_expires := now() + interval '5 minutes';
    insert into public.loyalty_codes (user_id, code, expires_at) values (v_user, v_code, v_expires)
    on conflict (code) do nothing;
    if not found then
      v_code := null; -- ese código ya existe: se intenta con otro
    end if;
  end loop;
  return jsonb_build_object('code', v_code, 'expiresAt', v_expires, 'lastActivity', greatest(
    (select max(created_at) from public.loyalty_stamps where user_id = v_user),
    (select max(redeemed_at) from public.loyalty_rewards where user_id = v_user)
  ));
end;
$$;

-- El mostrador ---------------------------------------------------------------------------
-- Dueño de un código vigente. Da 5 minutos extra para terminar de atender a quien ya se buscó.
create function public.loyalty_code_owner(p_code text, p_grace interval)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  select user_id into v_user from public.loyalty_codes where code = upper(p_code) and expires_at > now() - p_grace;
  if v_user is null then
    raise exception 'ese código ya se usó o ya venció. Pide que te muestre uno nuevo';
  end if;
  return v_user;
end;
$$;

create function public.local_day(p_at timestamptz)
returns date
language sql
stable
set search_path = ''
as $$ select (p_at at time zone 'America/Matamoros')::date; $$;

-- Cuántas veces le han puesto sello hoy (un doble sello cuenta como una).
create function public.loyalty_visits_today(p_cafe_id uuid, p_user_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(distinct visit_id)::integer from public.loyalty_stamps
  where cafe_id = p_cafe_id and user_id = p_user_id and undone_at is null
    and public.local_day(created_at) = public.local_day(now());
$$;

create function public.loyalty_customer(p_cafe_id uuid, p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  perform public.assert_loyalty_staff(p_cafe_id);
  v_user := public.loyalty_code_owner(p_code, interval '0');
  return jsonb_build_object(
    'name', (select name from public.loyalty_customers where user_id = v_user),
    'visitsToday', public.loyalty_visits_today(p_cafe_id, v_user),
    'dailyMax', (select daily_max from public.loyalty_programs where cafe_id = p_cafe_id),
    'card', public.loyalty_cards_of(v_user, p_cafe_id) -> 0
  );
end;
$$;

create function public.give_loyalty_stamp(p_cafe_id uuid, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_program public.loyalty_programs;
  v_card_id uuid;
  v_card public.loyalty_cards;
  v_visit uuid := gen_random_uuid();
  v_stamp bigint;
  v_times integer := 1;
begin
  perform public.assert_loyalty_staff(p_cafe_id);
  if not public.loyalty_is_open(p_cafe_id) then
    raise exception 'la tarjeta de esta cafetería no está activa';
  end if;
  v_user := public.loyalty_code_owner(p_code, interval '5 minutes');
  if v_user = auth.uid() then
    raise exception 'no puedes ponerte sellos a ti';
  end if;
  -- Una a la vez por persona, y se vuelve a revisar el código: dos toques no dan dos sellos.
  perform pg_advisory_xact_lock(hashtextextended('loyalty:' || v_user, 0));
  perform public.loyalty_code_owner(p_code, interval '5 minutes');
  delete from public.loyalty_codes where user_id = v_user;

  select * into v_program from public.loyalty_programs where cafe_id = p_cafe_id;
  if public.loyalty_visits_today(p_cafe_id, v_user) >= v_program.daily_max then
    raise exception 'ya tiene los sellos de hoy';
  end if;
  if v_program.double_weekday = extract(dow from public.local_day(now()))
    and public.loyalty_allows(p_cafe_id, 'loyalty_campaigns') then
    v_times := 2;
  end if;

  for i in 1..v_times loop
    v_card_id := public.open_loyalty_card(p_cafe_id, v_user);
    update public.loyalty_cards set stamps = stamps + 1 where id = v_card_id returning * into v_card;
    insert into public.loyalty_stamps (visit_id, card_id, cafe_id, user_id, staff_id)
    values (v_visit, v_card.id, p_cafe_id, v_user, auth.uid()) returning id into v_stamp;
    if v_card.stamps in (v_card.mid_at, v_card.goal) then
      insert into public.loyalty_rewards (card_id, stamp_id, cafe_id, user_id, label, expires_at)
      values (v_card.id, v_stamp, p_cafe_id, v_user,
        case when v_card.stamps = v_card.goal then v_card.reward else v_card.mid_reward end,
        now() + make_interval(days => v_card.reward_days));
    end if;
    if v_card.stamps = v_card.goal then
      update public.loyalty_cards set completed_at = now() where id = v_card.id;
    end if;
  end loop;
  return jsonb_build_object('visitId', v_visit, 'times', v_times, 'stamps', v_card.stamps, 'goal', v_card.goal);
end;
$$;

-- Deshace la última vez que se le puso sello, hasta 10 minutos después.
create function public.undo_loyalty_stamp(p_visit_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cafe uuid;
  v_user uuid;
  v_at timestamptz;
  v_stamp record;
begin
  select cafe_id, user_id, created_at into v_cafe, v_user, v_at
  from public.loyalty_stamps where visit_id = p_visit_id and undone_at is null limit 1;
  if v_cafe is null then
    raise exception 'ese sello ya se había deshecho';
  end if;
  perform public.assert_loyalty_staff(v_cafe);
  perform pg_advisory_xact_lock(hashtextextended('loyalty:' || v_user, 0));
  if v_at < now() - interval '10 minutes' then
    raise exception 'ya pasaron más de 10 minutos';
  end if;
  if exists (select 1 from public.loyalty_stamps where cafe_id = v_cafe and user_id = v_user and undone_at is null and created_at > v_at) then
    raise exception 'después le pusieron otro sello';
  end if;
  if exists (
    select 1 from public.loyalty_rewards r join public.loyalty_stamps s on s.id = r.stamp_id
    where s.visit_id = p_visit_id and r.redeemed_at is not null
  ) then
    raise exception 'ya se entregó el premio que ganó con ese sello';
  end if;

  for v_stamp in select id, card_id from public.loyalty_stamps where visit_id = p_visit_id and undone_at is null order by id desc loop
    update public.loyalty_stamps set undone_at = now() where id = v_stamp.id;
    if not found then
      continue;
    end if;
    delete from public.loyalty_rewards where stamp_id = v_stamp.id;
    -- Si este sello abrió la tarjeta siguiente, se quita para que la completa vuelva a quedar abierta.
    if exists (
      select 1 from public.loyalty_cards c join public.loyalty_cards o
        on o.cafe_id = c.cafe_id and o.user_id = c.user_id and o.completed_at is null and o.id <> c.id
      where c.id = v_stamp.card_id and c.completed_at is not null
    ) then
      update public.loyalty_stamps s set card_id = v_stamp.card_id
      from public.loyalty_cards o
      where s.card_id = o.id and o.cafe_id = v_cafe and o.user_id = v_user and o.completed_at is null;
      delete from public.loyalty_cards where cafe_id = v_cafe and user_id = v_user and completed_at is null;
    end if;
    update public.loyalty_cards set stamps = stamps - 1, completed_at = null where id = v_stamp.card_id;
  end loop;
end;
$$;

create function public.redeem_loyalty_reward(p_cafe_id uuid, p_code text, p_reward_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  perform public.assert_loyalty_staff(p_cafe_id);
  v_user := public.loyalty_code_owner(p_code, interval '5 minutes');
  if v_user = auth.uid() then
    raise exception 'no puedes darte premios a ti';
  end if;
  -- El código sigue sirviendo para el sello de esta visita; el premio solo se entrega una vez.
  update public.loyalty_rewards set redeemed_at = now(), redeemed_by = auth.uid()
  where id = p_reward_id and cafe_id = p_cafe_id and user_id = v_user and redeemed_at is null
    and (expires_at is null or expires_at > now() - interval '5 minutes');
  if not found then
    raise exception 'ese premio ya se entregó o ya venció';
  end if;
end;
$$;

-- Lo que ve quien administra la tarjeta --------------------------------------------------
create function public.loyalty_desk(p_cafe_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.loyalty_is_staff(p_cafe_id) then
    return null;
  end if;
  return jsonb_build_object(
    'cafe', (select jsonb_build_object('name', c.name, 'slug', c.slug, 'isVisible', public.cafe_is_visible(c.id))
      from public.cafes c where c.id = p_cafe_id),
    'allowed', public.loyalty_allows(p_cafe_id, 'loyalty'),
    'campaigns', public.loyalty_allows(p_cafe_id, 'loyalty_campaigns'),
    'program', (select jsonb_build_object(
        'isActive', p.is_active, 'color', p.color, 'stamp', p.stamp, 'tagline', p.tagline, 'goal', p.goal, 'reward', p.reward,
        'midAt', p.mid_at, 'midReward', p.mid_reward, 'minPurchase', p.min_purchase, 'dailyMax', p.daily_max,
        'rewardDays', p.reward_days, 'doubleWeekday', p.double_weekday)
      from public.loyalty_programs p where p.cafe_id = p_cafe_id),
    'customers', (select count(distinct user_id) from public.loyalty_cards where cafe_id = p_cafe_id),
    'stampsThisWeek', (select count(*) from public.loyalty_stamps
      where cafe_id = p_cafe_id and undone_at is null and created_at > now() - interval '7 days'),
    'rewardsGiven', (select count(*) from public.loyalty_rewards where cafe_id = p_cafe_id and redeemed_at is not null),
    -- Actividad rara: la misma cuenta puso sello a 10 visitas en 10 minutos, en los últimos 7 días.
    'alert', (
      select jsonb_build_object('staff', coalesce(pr.display_name, 'Una cuenta'), 'at', x.created_at)
      from (
        select v.staff_id, v.created_at,
          lag(v.created_at, 9) over (partition by v.staff_id order by v.created_at) as tenth
        from (
          select staff_id, visit_id, min(created_at) as created_at from public.loyalty_stamps
          where cafe_id = p_cafe_id and undone_at is null and created_at > now() - interval '7 days'
          group by staff_id, visit_id
        ) v
      ) x left join public.profiles pr on pr.id = x.staff_id
      where x.created_at - x.tenth <= interval '10 minutes'
      order by x.created_at desc limit 1
    ),
    'movements', (
      select coalesce(jsonb_agg(to_jsonb(m) order by m.at desc), '[]') from (
        select e.id, e.kind, e.at, e.label, e.times, coalesce(cu.name, 'Cliente') as customer, coalesce(pr.display_name, 'Cuenta borrada') as staff
        from (
          select visit_id::text as id, case when bool_and(undone_at is not null) then 'undone' else 'stamp' end as kind,
            min(created_at) as at, null::text as label, count(*)::integer as times, user_id, staff_id
          from public.loyalty_stamps where cafe_id = p_cafe_id group by visit_id, user_id, staff_id
          union all
          select id::text, 'reward', redeemed_at, label, 1, user_id, redeemed_by
          from public.loyalty_rewards where cafe_id = p_cafe_id and redeemed_at is not null
        ) e
        left join public.loyalty_customers cu on cu.user_id = e.user_id
        left join public.profiles pr on pr.id = e.staff_id
        order by e.at desc limit 60
      ) m
    )
  );
end;
$$;

create function public.save_loyalty_program(p_cafe_id uuid, p_program jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_campaigns boolean := public.loyalty_allows(p_cafe_id, 'loyalty_campaigns');
  v_new public.loyalty_programs;
begin
  perform public.assert_loyalty_staff(p_cafe_id);
  if not public.loyalty_allows(p_cafe_id, 'loyalty') then
    raise exception 'el nivel de esta cafetería no incluye la tarjeta';
  end if;
  v_new := jsonb_populate_record(null::public.loyalty_programs, p_program);
  insert into public.loyalty_programs as p (cafe_id, is_active, color, stamp, tagline, goal, reward, mid_at, mid_reward,
    min_purchase, daily_max, reward_days, double_weekday, updated_at)
  values (p_cafe_id, v_new.is_active, v_new.color, v_new.stamp, v_new.tagline, v_new.goal, v_new.reward,
    case when v_campaigns then v_new.mid_at end, case when v_campaigns then v_new.mid_reward end,
    v_new.min_purchase, v_new.daily_max, v_new.reward_days, case when v_campaigns then v_new.double_weekday end, now())
  on conflict (cafe_id) do update set
    is_active = excluded.is_active, color = excluded.color, stamp = excluded.stamp, tagline = excluded.tagline,
    goal = excluded.goal, reward = excluded.reward, mid_at = excluded.mid_at, mid_reward = excluded.mid_reward,
    min_purchase = excluded.min_purchase, daily_max = excluded.daily_max, reward_days = excluded.reward_days,
    double_weekday = excluded.double_weekday, updated_at = excluded.updated_at
  returning * into v_new;
  -- Las tarjetas que aún no tienen sellos sí toman las reglas nuevas.
  update public.loyalty_cards c
  set goal = v_new.goal, reward = v_new.reward, mid_at = v_new.mid_at, mid_reward = v_new.mid_reward, reward_days = v_new.reward_days
  where c.cafe_id = p_cafe_id and c.completed_at is null and c.stamps = 0;
end;
$$;

-- Pasar las tarjetas a una cuenta ----------------------------------------------------------
-- La sesión sin cuenta pide un comprobante, entra a su cuenta y con él se lleva sus tarjetas.
create function public.start_loyalty_transfer()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text := gen_random_uuid()::text;
begin
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is not true
    or not exists (select 1 from public.loyalty_customers where user_id = auth.uid()) then
    return null;
  end if;
  delete from public.loyalty_transfers where user_id = auth.uid() or expires_at < now();
  insert into public.loyalty_transfers (token_hash, user_id, expires_at)
  values (encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), auth.uid(), now() + interval '10 minutes');
  return v_token;
end;
$$;

create function public.claim_loyalty_transfer(p_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_to uuid := auth.uid();
  v_from uuid;
  v_card public.loyalty_cards;
  v_mine public.loyalty_cards;
  v_total integer;
begin
  if v_to is null then
    raise exception 'tu sesión expiró' using errcode = '42501';
  end if;
  delete from public.loyalty_transfers
  where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') and expires_at > now()
  returning user_id into v_from;
  if v_from is null or v_from = v_to then
    return;
  end if;
  -- Siempre en el mismo orden, para que dos pases cruzados no se bloqueen entre sí.
  perform pg_advisory_xact_lock(hashtextextended('loyalty:' || least(v_from, v_to), 0));
  perform pg_advisory_xact_lock(hashtextextended('loyalty:' || greatest(v_from, v_to), 0));

  insert into public.loyalty_customers (user_id, name)
  select v_to, name from public.loyalty_customers where user_id = v_from
  on conflict (user_id) do nothing;

  -- Si las dos tenían tarjeta empezada en la misma cafetería, se suman los sellos.
  for v_card in select * from public.loyalty_cards where user_id = v_from and completed_at is null loop
    select * into v_mine from public.loyalty_cards
    where user_id = v_to and cafe_id = v_card.cafe_id and completed_at is null;
    if not found then
      continue;
    end if;
    v_total := v_mine.stamps + v_card.stamps;
    if v_total < v_mine.goal then
      update public.loyalty_stamps set card_id = v_mine.id where card_id = v_card.id;
      update public.loyalty_rewards set card_id = v_mine.id where card_id = v_card.id;
      delete from public.loyalty_cards where id = v_card.id;
      update public.loyalty_cards set stamps = v_total where id = v_mine.id;
    else
      -- Juntas la completan: gana el premio y lo que sobra queda en la otra.
      update public.loyalty_cards set stamps = goal, completed_at = now() where id = v_mine.id;
      insert into public.loyalty_rewards (card_id, stamp_id, cafe_id, user_id, label, expires_at)
      select v_mine.id, max(s.id), v_mine.cafe_id, v_to, v_mine.reward, now() + make_interval(days => v_mine.reward_days)
      from public.loyalty_stamps s where s.card_id in (v_mine.id, v_card.id) having max(s.id) is not null;
      update public.loyalty_cards set stamps = least(v_total - v_mine.goal, goal - 1) where id = v_card.id;
    end if;
    -- Un premio intermedio que se alcanzó al sumar.
    if v_mine.mid_at is not null and v_mine.stamps < v_mine.mid_at and v_total >= v_mine.mid_at then
      insert into public.loyalty_rewards (card_id, stamp_id, cafe_id, user_id, label, expires_at)
      select v_mine.id, max(s.id), v_mine.cafe_id, v_to, v_mine.mid_reward, now() + make_interval(days => v_mine.reward_days)
      from public.loyalty_stamps s where s.card_id in (v_mine.id, v_card.id)
        and not exists (select 1 from public.loyalty_rewards r where r.card_id in (v_mine.id, v_card.id) and r.label = v_mine.mid_reward)
      having max(s.id) is not null;
    end if;
  end loop;

  update public.loyalty_cards set user_id = v_to where user_id = v_from;
  update public.loyalty_stamps set user_id = v_to where user_id = v_from;
  update public.loyalty_rewards set user_id = v_to where user_id = v_from;
  delete from auth.users where id = v_from and is_anonymous;
end;
$$;

-- Permisos de la API. Las funciones nacen abiertas para todos (20261216120000): aquí se cierran.
revoke execute on function
  public.loyalty_is_staff(uuid), public.loyalty_allows(uuid, text), public.loyalty_is_open(uuid), public.assert_loyalty_staff(uuid),
  public.open_loyalty_card(uuid, uuid), public.loyalty_cards_of(uuid, uuid), public.loyalty_code_owner(text, interval),
  public.loyalty_visits_today(uuid, uuid), public.local_day(timestamptz),
  public.list_loyalty_programs(), public.join_loyalty(uuid, text), public.my_loyalty(), public.my_loyalty_code(),
  public.loyalty_customer(uuid, text), public.give_loyalty_stamp(uuid, text), public.undo_loyalty_stamp(uuid),
  public.redeem_loyalty_reward(uuid, text, uuid), public.loyalty_desk(uuid), public.save_loyalty_program(uuid, jsonb),
  public.start_loyalty_transfer(), public.claim_loyalty_transfer(text)
  from public, anon, authenticated;
grant execute on function public.list_loyalty_programs() to anon, authenticated, service_role;
grant execute on function
  public.join_loyalty(uuid, text), public.my_loyalty(), public.my_loyalty_code(),
  public.loyalty_customer(uuid, text), public.give_loyalty_stamp(uuid, text), public.undo_loyalty_stamp(uuid),
  public.redeem_loyalty_reward(uuid, text, uuid), public.loyalty_desk(uuid), public.save_loyalty_program(uuid, jsonb),
  public.start_loyalty_transfer(), public.claim_loyalty_transfer(text)
  to authenticated, service_role;
