-- Ayudas para probar permisos. Cada prueba se deshace al terminar: ninguna afecta a la siguiente.
create schema tests;

create table tests.people (name text primary key, id uuid not null default gen_random_uuid(), is_anonymous boolean not null default false);
create table tests.results (id serial primary key, label text not null, problem text);

create function tests.id(p_name text) returns uuid language sql stable
as $$ select id from tests.people where name = p_name $$;

-- Corre `p_sql` como esa persona ('público' = sin sesión) y devuelve cuántas filas vio o cambió, o el código del error.
create function tests.attempt(p_who text, p_sql text) returns text
language plpgsql as $$
declare
  v_person tests.people;
  v_rows bigint;
begin
  if p_who <> 'público' then
    select * into strict v_person from tests.people where name = p_who;
  end if;
  begin
    perform set_config('request.jwt.claims', case when v_person.id is null then ''
      else jsonb_build_object('sub', v_person.id, 'is_anonymous', v_person.is_anonymous)::text end, true);
    execute format('set local role %I', case when v_person.id is null then 'anon' else 'authenticated' end);
    execute p_sql;
    get diagnostics v_rows = row_count;
    -- Este error deshace lo que hizo la prueba, también el rol y la sesión.
    raise exception using errcode = 'TS000', message = v_rows::text;
  exception
    when sqlstate 'TS000' then return sqlerrm || ' filas';
    when others then return sqlstate;
  end;
end;
$$;

create function tests.expect(p_label text, p_got text, p_wanted text) returns void language sql
as $$
  insert into tests.results (label, problem)
  values (p_label, case when p_got is distinct from p_wanted
    then format('se esperaba «%s» y salió «%s»', p_wanted, coalesce(p_got, 'nada')) end);
$$;

-- Ve o cambia exactamente estas filas.
create function tests.rows(p_who text, p_label text, p_sql text, p_rows integer) returns void language sql
as $$ select tests.expect(p_who || ': ' || p_label, tests.attempt(p_who, p_sql), p_rows || ' filas') $$;

-- La base lo rechaza. 42501 = sin permiso; P0001 = una regla de la función o del trigger.
create function tests.denied(p_who text, p_label text, p_sql text, p_code text default '42501') returns void language sql
as $$ select tests.expect(p_who || ': ' || p_label, tests.attempt(p_who, p_sql), p_code) $$;
