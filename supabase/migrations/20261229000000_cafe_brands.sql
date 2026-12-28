-- Marcas: juntan las sucursales de una misma cafetería. Cada sucursal sigue siendo una cafetería
-- completa, con su ficha, su pin, su horario y sus calificaciones.
-- Va en su propia tabla, como el nivel: los encargados editan su renglón de cafes, pero no pueden cambiar de marca.
-- La app sigue funcionando sin esta migración: solo no se ven ni se ligan sucursales.

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  created_at timestamptz not null default now()
);

create table public.cafe_brands (
  cafe_id uuid primary key references public.cafes (id) on delete cascade,
  brand_id uuid not null references public.brands (id) on delete cascade
);
create index cafe_brands_brand_idx on public.cafe_brands (brand_id);

alter table public.brands enable row level security;
alter table public.cafe_brands enable row level security;

create policy "Público lee la marca de cafeterías visibles" on public.cafe_brands
  for select to anon, authenticated using (public.cafe_is_visible(cafe_id));
create policy "Admin liga sucursales" on public.cafe_brands
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- La subconsulta también pasa por RLS: una marca con todas sus sucursales ocultas no se ve.
create policy "Público lee marcas con sucursales visibles" on public.brands
  for select to anon, authenticated using (exists (select 1 from public.cafe_brands cb where cb.brand_id = brands.id));
create policy "Admin administra marcas" on public.brands
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

grant select on public.brands, public.cafe_brands to anon, authenticated;
grant insert, update, delete on public.brands, public.cafe_brands to authenticated;
grant all on public.brands, public.cafe_brands to service_role;

-- Liga dos cafeterías. Si ninguna tiene marca, la crea con `p_brand_name`; si cada una tiene la suya,
-- se quedan todas en la de `p_cafe_id`. Respeta RLS (security invoker), pero avisa en vez de no hacer nada.
create function public.link_cafes(p_cafe_id uuid, p_other_id uuid, p_brand_name text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_brand uuid;
  v_other uuid;
begin
  if not public.is_admin() then
    raise exception 'solo un administrador puede ligar sucursales' using errcode = '42501';
  end if;
  if p_cafe_id = p_other_id then
    raise exception 'una cafetería no puede ser sucursal de sí misma';
  end if;
  select brand_id into v_brand from public.cafe_brands where cafe_id = p_cafe_id;
  select brand_id into v_other from public.cafe_brands where cafe_id = p_other_id;

  if v_brand is not null and v_other is not null and v_brand <> v_other then
    update public.cafe_brands set brand_id = v_brand where brand_id = v_other;
    delete from public.brands where id = v_other;
    return;
  end if;

  v_brand := coalesce(v_brand, v_other);
  if v_brand is null then
    insert into public.brands (name) values (p_brand_name) returning id into v_brand;
  end if;
  insert into public.cafe_brands (cafe_id, brand_id) values (p_cafe_id, v_brand), (p_other_id, v_brand)
  on conflict (cafe_id) do nothing;
end;
$$;

-- Separa una cafetería de su marca. Una marca con una sola sucursal ya no junta nada: se borra.
create function public.unlink_cafe(p_cafe_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_brand uuid;
begin
  if not public.is_admin() then
    raise exception 'solo un administrador puede separar sucursales' using errcode = '42501';
  end if;
  delete from public.cafe_brands where cafe_id = p_cafe_id returning brand_id into v_brand;
  if (select count(*) from public.cafe_brands where brand_id = v_brand) < 2 then
    delete from public.brands where id = v_brand;
  end if;
end;
$$;

revoke execute on function public.link_cafes(uuid, uuid, text), public.unlink_cafe(uuid) from public, anon;
grant execute on function public.link_cafes(uuid, uuid, text), public.unlink_cafe(uuid) to authenticated, service_role;

-- Para que la API vea las tablas nuevas de inmediato.
notify pgrst, 'reload schema';
