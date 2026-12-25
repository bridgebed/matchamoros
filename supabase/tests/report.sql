select '✗ ' || label || ': ' || problem from tests.results where problem is not null order by id;
select count(*) filter (where problem is null) || ' de ' || count(*) || ' pruebas de permisos pasaron' from tests.results;
do $$
begin
  if not exists (select 1 from tests.results) or exists (select 1 from tests.results where problem is not null) then
    raise exception 'Hay permisos que no son los esperados';
  end if;
end $$;
