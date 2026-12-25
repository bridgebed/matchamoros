-- Guarda uno o varios productos con sus precios en una sola transacción: se guarda todo o nada.
-- Respeta RLS (security invoker): solo el administrador y quien está a cargo de la cafetería.
--
-- p_items: [{"id":null,"category_key":"espresso","name":"Latte","description":null,"tags":[],"is_available":true,
--            "available_from":null,"available_until":null,"prices":[{"size_label":"Único","price_mxn":55}]}, ...]
-- Sin id se crea; con id se actualiza. "prices" trae todas las presentaciones: la que falte se quita.
-- Devuelve los ids en el mismo orden.
create function public.save_menu_items(p_cafe_id uuid, p_items jsonb)
returns uuid[]
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_item jsonb;
  v_prices jsonb;
  v_id uuid;
  v_ids uuid[] := '{}';
begin
  for v_item in select value from jsonb_array_elements(p_items) loop
    if v_item ->> 'id' is null then
      insert into public.menu_items (
        cafe_id, category_key, name, description, tags, is_available, available_from, available_until
      )
      values (
        p_cafe_id,
        v_item ->> 'category_key',
        v_item ->> 'name',
        v_item ->> 'description',
        array(select jsonb_array_elements_text(v_item -> 'tags')),
        (v_item ->> 'is_available')::boolean,
        (v_item ->> 'available_from')::date,
        (v_item ->> 'available_until')::date
      )
      returning id into v_id;
    else
      update public.menu_items set
        category_key = v_item ->> 'category_key',
        name = v_item ->> 'name',
        description = v_item ->> 'description',
        tags = array(select jsonb_array_elements_text(v_item -> 'tags')),
        is_available = (v_item ->> 'is_available')::boolean,
        available_from = (v_item ->> 'available_from')::date,
        available_until = (v_item ->> 'available_until')::date
      where id = (v_item ->> 'id')::uuid and cafe_id = p_cafe_id
      returning id into v_id;

      if v_id is null then
        raise exception '"%" ya no existe o no puedes editarlo', v_item ->> 'name';
      end if;
    end if;

    v_prices := v_item -> 'prices';

    delete from public.menu_item_prices p
    where p.menu_item_id = v_id
      and not exists (
        select 1 from jsonb_array_elements(v_prices) n where n ->> 'size_label' = p.size_label
      );

    -- Historial: solo un precio nuevo o distinto al vigente agrega una fila.
    insert into public.menu_item_prices (menu_item_id, size_label, price_mxn)
    select v_id, n ->> 'size_label', (n ->> 'price_mxn')::numeric
    from jsonb_array_elements(v_prices) n
    where not exists (
      select 1 from public.menu_item_current_prices c
      where c.menu_item_id = v_id
        and c.size_label = n ->> 'size_label'
        and c.price_mxn = (n ->> 'price_mxn')::numeric(8, 2)
    );

    v_ids := v_ids || v_id;
  end loop;

  return v_ids;
end;
$$;

revoke execute on function public.save_menu_items(uuid, jsonb) from public, anon;
grant execute on function public.save_menu_items(uuid, jsonb) to authenticated, service_role;

-- Para que la API vea la función nueva de inmediato.
notify pgrst, 'reload schema';
